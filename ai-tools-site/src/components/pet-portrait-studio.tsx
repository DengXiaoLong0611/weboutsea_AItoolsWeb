'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { copy, studioCopy, portraitResultCopy } from '@/lib/pet-portrait/copy';
import {
  sceneIds,
  scenes,
  sceneName,
  portraitRequestLimit,
  previewQueue,
  previewLimit,
  referenceRoles,
  type PortraitCategory,
  type PortraitSubjects,
  type Scene,
} from '@/lib/pet-portrait/catalog';
import { restorePortraitDraft } from '@/lib/pet-portrait/workflow';
import { estimateParallelProgress, runConcurrentBatch } from '@/lib/pet-portrait/batch-runner';
import { isPortraitHeic, portraitPhotoAccept, portraitUploadLimits, validatePortraitPhoto } from '@/lib/pet-portrait/upload';
import { trackEvent } from '@/lib/analytics/events';
import { usePortraitLanguage } from './pet-portrait-chrome';
import PortraitRounds from './portrait-rounds';
import { GenerationWallet } from './generation-wallet';
import { PortraitPlans } from './portrait-price';

const api = '/api/pet-portrait';
const imageUrl = (action: string, scene: Scene) => `${api}?action=${action}&scene=${scene}`;

type Gallery = {
  scenes: Scene[];
  paid: Scene[];
  previewRemaining?: number;
  signedIn?: boolean;
};

type ProgressStage = 'preparing' | 'uploading' | 'retrying' | 'queued' | 'processing' | 'loading';

type Job = {
  id: string;
  scene: Scene;
  status: 'uploading' | 'queued' | 'processing' | 'completed' | 'failed';
  retryCount: number;
  errorCode?: string;
  canRetry?: boolean;
};

const explicitFailures = new Set([
  'creditsRequired',
  'creditsUnavailable',
  'moderationBlocked',
  'moderationUnavailable',
  'generationFailed',
  'creditReversalPending',
  'creditsLogin',
  'trialBusy',
  'trialUnavailable',
]);

function portraitFailure(job: Job) {
  if (job.errorCode && explicitFailures.has(job.errorCode)) return job.errorCode;
  return job.canRetry ? 'generation' : 'reviewRequired';
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...options, cache: 'no-store' });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'unavailable');
  return body;
}

async function preparePhoto(file: File) {
  const bitmap = await createImageBitmap(file).catch(async error => {
    if (!isPortraitHeic(file)) throw error;
    const { heicTo } = await import('heic-to/csp');
    return heicTo({ blob: file, type: 'bitmap' });
  });
  try {
    const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('files');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
      if (blob && blob.size <= 1_800_000) resolve(blob);
      else reject(new Error('files'));
    }, 'image/jpeg', 0.88));
    return {
      file: new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: blob.type }),
      small: Math.min(bitmap.width, bitmap.height),
    };
  } finally {
    bitmap.close();
  }
}

export default function PetPortraitStudio({ locale }: { locale: 'en' | 'zh' }) {
  const language = usePortraitLanguage(locale);
  const [draftReady, setDraftReady] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [monitoring, setMonitoring] = useState(false);
  const [recoveryLink, setRecoveryLink] = useState('');
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [gallery, setGallery] = useState<Gallery>();
  const [first, setFirst] = useState<Scene>('studio');
  const [subjects, setSubjects] = useState<PortraitSubjects>('person-pet');
  const [category, setCategory] = useState<PortraitCategory | 'all'>('all');
  const [started, setStarted] = useState<number>();
  const [elapsed, setElapsed] = useState(0);
  const [batch, setBatch] = useState({ total: 0, ready: 0, stepStarted: 0 });
  const [unlocking, setUnlocking] = useState<Scene>();
  const [unlockIssue, setUnlockIssue] = useState<{ scene: Scene; reason: string }>();
  const [progressStage, setProgressStage] = useState<ProgressStage>();
  const [error, setError] = useState('');
  const [modal, setModal] = useState<{ scene: Scene; print: boolean }>();
  const [printReady, setPrintReady] = useState(false);
  const [dedication, setDedication] = useState('');
  const photoSelection = useRef({ person: 0, pet: 0 });
  const [preparingPhoto, setPreparingPhoto] = useState({ person: false, pet: false });
  const [personFile, setPersonFile] = useState<File>();
  const [petFile, setPetFile] = useState<File>();
  const [personPreview, setPersonPreview] = useState('');
  const [petPreview, setPetPreview] = useState('');
  const [photoErrors, setPhotoErrors] = useState<{ person: string; pet: string }>({ person: '', pet: '' });
  const [photoWarnings, setPhotoWarnings] = useState<{ person: string; pet: string }>({ person: '', pet: '' });
  const [confirming, setConfirming] = useState(false);
  const [showAllLooks, setShowAllLooks] = useState(false);
  const [extraRequest, setExtraRequest] = useState('');
  const [dragTarget, setDragTarget] = useState<'person' | 'pet'>();
  const [failedJobId, setFailedJobId] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const creditRecovery = useRef<HTMLDivElement>(null);
  const recoveryRequest = useRef<Promise<unknown> | null>(null);

  const t = copy[language];
  const studio = studioCopy[language];
  const resultCopy = portraitResultCopy[language];
  const languageQuery = language === 'es' || language === 'fr' ? `?lang=${language}` : '';
  const name = (scene: Scene) => sceneName(scene, language);
  const needsPerson = subjects === 'person-pet';
  const personPetCount = sceneIds.filter(id => scenes[id].subjects === 'person-pet').length;
  const petOnlyCount = sceneIds.filter(id => scenes[id].subjects === 'pet-only').length;
  const visibleScenes = sceneIds.filter(
    id => scenes[id].subjects === subjects
      && (category === 'all' || scenes[id].category === category)
      && !gallery?.scenes.includes(id),
  );
  const selectedLook = visibleScenes.includes(first) ? first : visibleScenes[0];
  const lookCards = showAllLooks
    ? visibleScenes
    : [
      ...visibleScenes.slice(0, 3),
      selectedLook && !visibleScenes.slice(0, 3).includes(selectedLook) ? selectedLook : visibleScenes[3],
    ].filter((scene): scene is Scene => Boolean(scene));

  const guest = Boolean(gallery && !gallery.signedIn);
  const previewRemaining = gallery?.previewRemaining ?? previewLimit;
  const canStart = Boolean(gallery) && previewRemaining > 0;
  const trialUsed = Boolean(gallery) && !canStart;
  const returnToStudio = `/${locale}/tools/pet-portrait${languageQuery}#portrait-results`;
  const loginUrl = `/auth/login?lang=${language}&next=${encodeURIComponent(returnToStudio)}`;
  const photosReady = Number(Boolean(petFile)) + Number(needsPerson && Boolean(personFile));
  const photosNeeded = needsPerson ? 2 : 1;
  const isUnpaid = (scene: Scene) => !gallery?.paid.includes(scene);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      let saved: unknown;
      try { saved = JSON.parse(sessionStorage.getItem('pet-portrait-draft') || '{}'); } catch { saved = {}; }
      const draft = restorePortraitDraft(saved, new URLSearchParams(window.location.search).get('look'));
      setFirst(draft.look);
      setSubjects(draft.subjects);
      setCategory(draft.category);
      setDraftReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!draftReady) return;
    try {
      sessionStorage.setItem('pet-portrait-draft', JSON.stringify({ look: first, subjects, category }));
    } catch {
      // Keep the in-memory workflow functional when storage is unavailable.
    }
  }, [first, subjects, category, draftReady]);

  function changeFilters(nextSubjects: PortraitSubjects, nextCategory: PortraitCategory | 'all') {
    setSubjects(nextSubjects);
    setCategory(nextCategory);
    setShowAllLooks(false);
    const candidates = sceneIds.filter(
      id => scenes[id].subjects === nextSubjects && (nextCategory === 'all' || scenes[id].category === nextCategory),
    );
    if (!candidates.includes(first)) setFirst(candidates[0]);
    setPhotoErrors({ person: '', pet: '' });
  }

  useEffect(() => {
    let alive = true;
    const url = new URL(window.location.href);
    async function load() {
      const recovery = new URLSearchParams(url.hash.slice(1)).get('restore');
      if (recovery) {
        url.hash = '';
        window.history.replaceState(null, '', url);
        recoveryRequest.current ??= request(api + '?action=restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: recovery }),
        });
      }
      if (recoveryRequest.current) await recoveryRequest.current;
      return request<Gallery>(api);
    }
    load().then(async value => {
      if (!alive) return;
      setGallery(value);
      const existing = await request<{ jobs: Job[] }>(api + '?action=jobs');
      if (!alive) return;
      setJobs(existing.jobs);
      setMonitoring(existing.jobs.some(job => ['uploading', 'queued', 'processing'].includes(job.status)));
      const failed = existing.jobs.find(job => job.canRetry);
      if (failed) setFailedJobId(failed.id);
    }).catch(e => { if (alive) setError(e.message); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!monitoring) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const state = await request<{ jobs: Job[] }>(api + '?action=jobs');
        if (!alive) return;
        setJobs(state.jobs);
        const active = state.jobs.some(job => ['uploading', 'queued', 'processing'].includes(job.status));
        if (!active) {
          setGallery(await request<Gallery>(api));
          if (alive) setMonitoring(false);
        }
        const failed = state.jobs.find(job => job.canRetry);
        if (failed) setFailedJobId(failed.id);
        if (active && alive) timer = setTimeout(refresh, 2000);
      } catch {
        if (alive) timer = setTimeout(refresh, 5000);
      }
    }
    void refresh();
    return () => { alive = false; clearTimeout(timer); };
  }, [monitoring]);

  useEffect(() => {
    if (started === undefined) return;
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [started]);

  useEffect(() => {
    if (gallery?.scenes.length && window.location.hash === '#portrait-results') {
      document.getElementById('portrait-results')?.scrollIntoView();
    }
  }, [gallery?.scenes.length]);

  useEffect(() => {
    if (modal && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [modal]);

  useEffect(() => () => {
    if (personPreview) URL.revokeObjectURL(personPreview);
  }, [personPreview]);

  useEffect(() => () => {
    if (petPreview) URL.revokeObjectURL(petPreview);
  }, [petPreview]);

  async function setPhoto(role: 'person' | 'pet', file?: File) {
    const setFile = role === 'person' ? setPersonFile : setPetFile;
    const setPreview = role === 'person' ? setPersonPreview : setPetPreview;
    const selection = ++photoSelection.current[role];
    setPreparingPhoto(current => ({ ...current, [role]: false }));
    setFile(undefined);
    setPreview('');
    setPhotoErrors(current => ({ ...current, [role]: '' }));
    setPhotoWarnings(current => ({ ...current, [role]: '' }));
    if (!file) return;
    const validation = validatePortraitPhoto(file);
    if (!validation.ok) {
      setPhotoErrors(current => ({
        ...current,
        [role]: validation.reason === 'size' ? t.fileSize : t.fileType,
      }));
      return;
    }
    setPreparingPhoto(current => ({ ...current, [role]: true }));
    try {
      const prepared = await preparePhoto(file);
      if (photoSelection.current[role] !== selection) return;
      setFile(prepared.file);
      setPreview(URL.createObjectURL(prepared.file));
      trackEvent(role === 'person' ? 'upload_person' : 'upload_pet', { locale, language, subjects });
      if (prepared.small < portraitUploadLimits.recommendedPixels) {
        setPhotoWarnings(current => ({ ...current, [role]: t.lowResolution }));
      }
    } catch {
      if (photoSelection.current[role] === selection) {
        setPhotoErrors(current => ({ ...current, [role]: t.readPhoto }));
      }
    } finally {
      if (photoSelection.current[role] === selection) {
        setPreparingPhoto(current => ({ ...current, [role]: false }));
      }
    }
  }

  function continueToConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canStart || processing || !draftReady) return;
    if ((needsPerson && !personFile) || !petFile) {
      setPhotoErrors({
        person: !needsPerson || personFile ? '' : t.missingPerson,
        pet: petFile ? '' : t.missingPet,
      });
      return;
    }
    setError('');
    setConfirming(true);
  }

  async function pollJob(jobId: string) {
    const deadline = Date.now() + 240_000;
    while (Date.now() < deadline) {
      const { job } = await request<{ job: Job }>(api + '?action=job&job=' + encodeURIComponent(jobId), { cache: 'no-store' });
      if (job.status === 'completed' || job.status === 'failed') return job;
      setProgressStage(job.status);
      await new Promise(resolve => window.setTimeout(resolve, 1500));
    }
    throw new Error('stillProcessing');
  }

  async function generate() {
    if (!gallery || !canStart || !selectedLook || monitoring || started !== undefined || (needsPerson && !personFile) || !petFile) return;
    setError('');
    setElapsed(0);
    const queue = previewQueue(selectedLook, gallery.scenes).slice(0, previewRemaining);
    const startTime = Date.now();
    setStarted(startTime);
    setBatch({ total: queue.length, ready: 0, stepStarted: 0 });
    setProgressStage('preparing');
    trackEvent('generate_start', { locale, language, scene: selectedLook, subjects, count: queue.length });
    try {
      const person = needsPerson ? personFile : undefined;
      const pet = petFile;
      const outcomes = await runConcurrentBatch(queue, async scene => {
        setProgressStage(current => current === 'processing' ? current : 'uploading');
        const payload = new FormData();
        if (referenceRoles(scene).includes('person') && person) payload.append('person', person, 'person.jpg');
        payload.append('pet', pet, 'pet.jpg');
        payload.append('scene', scene);
        if (extraRequest.trim()) payload.append('extraRequest', extraRequest.trim());
        const idempotencyKey = crypto.randomUUID();
        const { job } = await request<{ job: Job }>(
          api + '?action=job',
          {
            method: 'POST',
            body: payload,
            headers: { 'Idempotency-Key': idempotencyKey },
            signal: AbortSignal.timeout(30_000),
          },
        );
        setProgressStage(current => current === 'processing' ? current : (job.status === 'completed' || job.status === 'failed' ? 'loading' : job.status));
        setMonitoring(true);
        const completed = await pollJob(job.id);
        if (completed.status === 'failed') {
          if (completed.canRetry) setFailedJobId(completed.id);
          const reason = portraitFailure(completed);
          trackEvent('generate_failed', { locale, language, scene, reason });
          throw new Error(reason);
        }
        trackEvent('generate_success', { locale, language, scene, subjects });
        setBatch(current => ({ ...current, ready: current.ready + 1 }));
        setGallery(current => current && {
          ...current,
          scenes: current.scenes.includes(scene) ? current.scenes : [...current.scenes, scene],
        });
      }, 3);
      const firstFailure = outcomes.find(outcome => !outcome.ok);
      if (outcomes.some(outcome => outcome.ok)) {
        requestAnimationFrame(() => document.getElementById('portrait-results')?.scrollIntoView());
      }
      if (firstFailure && !firstFailure.ok) {
        throw firstFailure.error;
      }
      try { setGallery(await request<Gallery>(api, { cache: 'no-store' })); }
      catch { /* Keep the completed portrait visible while permissions refresh. */ }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'generation');
      try { setGallery(await request<Gallery>(api)); } catch { /* Keep the previews already displayed. */ }
    } finally {
      setStarted(undefined);
      setProgressStage(undefined);
      setConfirming(false);
    }
  }

  async function unlock(scene: Scene) {
    if (unlocking) return;
    setUnlocking(scene);
    setUnlockIssue(undefined);
    try {
      await request(api + '?action=unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scene }),
      });
      setGallery(current => current && { ...current, paid: [...new Set([...current.paid, scene])] });
    } catch (cause) {
      setUnlockIssue({ scene, reason: cause instanceof Error ? cause.message : 'unavailable' });
    } finally {
      setUnlocking(undefined);
    }
  }

  function open(scene: Scene, print = false) {
    setPrintReady(false);
    setModal({ scene, print });
    trackEvent('preview_view', { locale, language, scene, surface: print ? 'print' : 'modal' });
  }

  async function manageRecovery(revoke = false) {
    if (recoveryBusy) return;
    setRecoveryBusy(true);
    setError('');
    try {
      if (revoke) {
        await request(api + '?action=revoke-recovery', { method: 'POST' });
        setRecoveryLink('');
      } else {
        const { token } = await request<{ token: string }>(api + '?action=recovery', { method: 'POST' });
        const url = new URL(`/${locale}/tools/pet-portrait`, window.location.origin);
        if (language === 'es' || language === 'fr') url.searchParams.set('lang', language);
        url.hash = 'restore=' + token;
        setRecoveryLink(url.href);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'recovery');
    } finally {
      setRecoveryBusy(false);
    }
  }

  async function deleteGallery() {
    if (!window.confirm(language === 'zh' ? '删除当前访客的全部合照、草稿和任务记录？' : 'Delete all portraits, drafts and job records for this visitor?')) return;
    try {
      await request<{ deleted: boolean }>(api, { method: 'DELETE' });
      setGallery(current => current && ({ ...current, scenes: [], paid: [] }));
      void setPhoto('person');
      void setPhoto('pet');
      setExtraRequest('');
      setJobs([]);
      setMonitoring(false);
      setFailedJobId('');
      setRecoveryLink('');
      try { sessionStorage.removeItem('pet-portrait-draft'); } catch { /* Optional storage. */ }
      setGallery(await request<Gallery>(api));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'generation');
    }
  }

  async function retryFailedJob() {
    if (!failedJobId || started !== undefined) return;
    setError('');
    setElapsed(0);
    setStarted(Date.now());
    setBatch({ total: 1, ready: 0, stepStarted: 0 });
    setProgressStage('retrying');
    try {
      const { job } = await request<{ job: Job }>(api + '?action=retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: failedJobId }),
        signal: AbortSignal.timeout(30_000),
      });
      const completed = await pollJob(job.id);
      if (completed.status === 'failed') {
        if (!completed.canRetry) setFailedJobId('');
        throw new Error(portraitFailure(completed));
      }
      setFailedJobId('');
      setProgressStage('loading');
      setGallery(await request<Gallery>(api));
      setBatch(current => ({ ...current, ready: 1 }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'generation');
    } finally {
      setStarted(undefined);
      setProgressStage(undefined);
    }
  }

  const processing = started !== undefined || monitoring;
  const needsCredits = error === 'creditsRequired' && Boolean(gallery?.signedIn) && !processing;
  useEffect(() => {
    if (needsCredits) creditRecovery.current?.focus();
  }, [needsCredits]);

  const monitoredStage = jobs.some(job => job.status === 'processing') ? 'processing'
    : jobs.some(job => job.status === 'queued') ? 'queued'
    : jobs.some(job => job.status === 'uploading') ? 'uploading'
    : 'loading';
  const batchComplete = batch.total > 0 && batch.ready === batch.total;
  const estimate = estimateParallelProgress(batch.total, batch.ready, elapsed - batch.stepStarted);

  const freeMessage = language === 'zh'
    ? '本相册可免费生成最多三张带水印预览。'
    : language === 'es'
      ? 'Hasta tres vistas previas gratuitas con marca de agua.'
      : language === 'fr'
        ? 'Jusqu’à trois aperçus gratuits avec filigrane.'
        : 'Up to three free watermarked previews per gallery.';

  const creditErrors: Record<string, string> = language === 'zh'
    ? {
      creditsLogin: '请登录后选择原片。',
      creditsRequired: '请先选择原片套餐。',
      creditsUnavailable: '套餐暂不可用。',
      moderationBlocked: '本次请求未通过内容审核。',
      moderationUnavailable: '内容审核暂不可用。',
      creditReversalPending: '退还名额待核实，请联系支持。',
      generationFailed: '生成失败，名额已退回。',
    }
    : {
      creditsLogin: 'Sign in to select your originals.',
      creditsRequired: 'Choose a package to unlock this portrait.',
      creditsUnavailable: 'Packages are temporarily unavailable.',
      moderationBlocked: 'This request did not pass content moderation.',
      moderationUnavailable: 'Content moderation is temporarily unavailable.',
      creditReversalPending: 'The restoration of your portrait allowance is pending. Please contact support.',
      generationFailed: 'Generation failed and your portrait allowance was restored.',
    };

  const translatedError = creditErrors[error] ?? (Object.hasOwn(t, error) ? t[error as keyof typeof t] : undefined);
  const trialError = error === 'trialBusy' || error === 'trialUnavailable' ? studio[error] : undefined;
  const message = trialError ?? (typeof translatedError === 'string' ? translatedError : processing ? '' : t.generation);

  return (
    <>
      {Boolean(gallery?.paid.length) && (
        <section className="portrait-recovery">
          <button type="button" disabled={recoveryBusy} onClick={() => void manageRecovery()}>{t.saveRecovery}</button>
          <button type="button" disabled={recoveryBusy} onClick={() => void manageRecovery(true)}>{t.revokeRecovery}</button>
          {recoveryBusy && <progress aria-label={t.saveRecovery} />}
          {recoveryLink && (
            <label>
              {t.recoveryNotice}
              <input readOnly value={recoveryLink} onFocus={event => event.target.select()} />
            </label>
          )}
        </section>
      )}

      <section className="portrait-studio" id="studio">
        {trialUsed && !gallery?.scenes.length && !processing && (
          <p role="status">{language === 'zh' ? '本相册的免费预览额度已用完。' : 'This gallery has used its free previews.'}</p>
        )}

        {(!gallery || (gallery.scenes.length < previewLimit && !trialUsed)) && !confirming && (
          <form onSubmit={continueToConfirm}>
            <h2>{t.form}</h2>
            <fieldset disabled={processing || !draftReady || !canStart}>
              <div className="portrait-filters">
                <label>
                  {t.subjectsLabel}
                  <select value={subjects} onChange={event => changeFilters(event.target.value as PortraitSubjects, category)}>
                    <option value="person-pet">{t.personPetLabel} · {personPetCount}</option>
                    <option value="pet-only">{t.petOnlyLabel} · {petOnlyCount}</option>
                  </select>
                </label>
                <label>
                  {t.categoryLabel}
                  <select value={category} onChange={event => changeFilters(subjects, event.target.value as PortraitCategory | 'all')}>
                    {(['all', 'studio', 'cozy', 'outdoors', 'playful'] as const).map(id => (
                      <option key={id} value={id}>{t.categories[id]}</option>
                    ))}
                  </select>
                </label>
              </div>

              <fieldset className="portrait-look-picker">
                <legend>{studio.chooseLook}</legend>
                <div className="portrait-look-cards">
                  {lookCards.map(scene => (
                    <label className="portrait-look-card" key={scene}>
                      <input
                        type="radio"
                        name="portrait-look"
                        checked={selectedLook === scene}
                        onChange={() => {
                          setFirst(scene);
                          trackEvent('select_style', { locale, language, scene, subjects, category: scenes[scene].category });
                        }}
                      />
                      <Image
                        src={`/tools/pet-portrait/scenes/${scene}.webp`}
                        alt=""
                        width={256}
                        height={320}
                        sizes="(max-width: 540px) 44vw, 260px"
                      />
                      <span>{name(scene)}</span>
                    </label>
                  ))}
                </div>
                {visibleScenes.length > 4 && (
                  <button
                    type="button"
                    className="portrait-more-looks"
                    aria-expanded={showAllLooks}
                    onClick={() => setShowAllLooks(current => !current)}
                  >
                    {showAllLooks ? studio.fewerLooks : studio.allLooks}
                  </button>
                )}
              </fieldset>

              <h3 className="portrait-upload-title">{studio.addPhotos}</h3>
              <p className="portrait-photo-count" role="status">{studio.ready(photosReady, photosNeeded)}</p>
              <div className="portrait-upload-grid">
                {referenceRoles(first).map(role => {
                  const file = role === 'person' ? personFile : petFile;
                  const preview = role === 'person' ? personPreview : petPreview;
                  const errors = role === 'person' ? photoErrors.person : photoErrors.pet;
                  const warning = role === 'person' ? photoWarnings.person : photoWarnings.pet;
                  return (
                    <div
                      className={`portrait-upload-slot ${dragTarget === role ? 'is-dragging' : ''}`}
                      key={role}
                      onDragEnter={event => { event.preventDefault(); setDragTarget(role); }}
                      onDragOver={event => event.preventDefault()}
                      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragTarget(undefined); }}
                      onDrop={event => { event.preventDefault(); setDragTarget(undefined); void setPhoto(role, event.dataTransfer.files[0]); }}
                    >
                      <strong>{role === 'person' ? t.person : t.pet}</strong>
                      {preview ? (
                        <div className="portrait-upload-preview">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={preview} alt={role === 'person' ? t.person : t.pet} />
                          <span>{file?.name}</span>
                        </div>
                      ) : (
                        <p>{role === 'person' ? t.personTip : t.petTip}</p>
                      )}
                      <div className="portrait-upload-actions">
                        <label className="portrait-upload-button">
                          {file ? t.replace : t.uploadPhoto}
                          <input
                            type="file"
                            accept={portraitPhotoAccept}
                            onChange={event => {
                              const picked = event.currentTarget.files?.[0];
                              event.currentTarget.value = '';
                              if (picked) void setPhoto(role, picked);
                            }}
                          />
                        </label>
                        {file && <button type="button" onClick={() => void setPhoto(role)}>{t.remove}</button>}
                      </div>
                      <p className="portrait-photo-guide">{role === 'person' ? studio.personGuide : studio.petGuide}</p>
                      {preparingPhoto[role] && <p role="status"><progress aria-label={t.progress.preparing} /> {t.progress.preparing}</p>}
                      {warning && <p className="portrait-upload-warning" role="status">{warning}</p>}
                      {errors && <p className="portrait-upload-error" role="alert">{errors}</p>}
                    </div>
                  );
                })}
              </div>

              <details className="portrait-advanced">
                <summary>{t.advanced}</summary>
                <label htmlFor="portrait-extra-request">{t.extraRequestLabel}</label>
                <textarea
                  id="portrait-extra-request"
                  rows={2}
                  maxLength={portraitRequestLimit}
                  value={extraRequest}
                  placeholder={t.extraRequestExample}
                  aria-describedby="portrait-extra-hint"
                  onChange={event => setExtraRequest(event.target.value)}
                />
                <p id="portrait-extra-hint">{t.extraRequestHint}</p>
              </details>

              <p>{t.consent}</p>
              <div className="portrait-submit">
                <button className="portrait-button" disabled={!canStart || !selectedLook || photosReady !== photosNeeded}>
                  {t.continue}
                </button>
                <small>
                  {`${freeMessage} (${previewRemaining} ${language === 'zh' ? '张可用' : language === 'es' ? 'disponibles' : language === 'fr' ? 'disponibles' : 'remaining'}) · ${resultCopy.unlock}`}
                </small>
              </div>
            </fieldset>
          </form>
        )}

        {confirming && !processing && (
          <section className="portrait-confirm" aria-labelledby="portrait-confirm-title">
            <h2 id="portrait-confirm-title">{t.checkSetup}</h2>
            <div className="portrait-confirm-grid">
              {[...(needsPerson ? [{ preview: personPreview, label: t.person }] : []), { preview: petPreview, label: t.pet }].map(item => (
                <figure key={item.label}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.preview} alt={item.label} />
                  <figcaption>{item.label}</figcaption>
                </figure>
              ))}
            </div>
            <p><strong>{t.look}:</strong> {selectedLook && name(selectedLook)}</p>
            {extraRequest.trim() && <p className="portrait-confirm-request"><strong>{t.extraRequestLabel}</strong> {extraRequest.trim()}</p>}
            <div className="portrait-confirm-actions">
              <button type="button" className="portrait-button secondary" onClick={() => setConfirming(false)}>{t.backStep}</button>
              <button type="button" className="portrait-button" disabled={processing} onClick={() => void generate()}>
                {resultCopy.generate}
              </button>
            </div>
            <p>{freeMessage} {resultCopy.unlock}.</p>
          </section>
        )}

        {(processing || batchComplete) && (
          <div className="portrait-progress">
            <div className="portrait-progress-header">
              <span role="status">
                {batchComplete ? resultCopy.ready : t.progress[progressStage ?? monitoredStage]}
                {batch.total > 0 && ` · ${batch.ready}/${batch.total}`}
              </span>
              {estimate !== undefined && <span aria-hidden="true">{estimate}%</span>}
            </div>
            <progress className="portrait-estimated-progress" max={100} value={estimate} aria-label={resultCopy.estimateLabel} />
            {!batchComplete && <p><strong>{resultCopy.estimateTime}</strong></p>}
            {!batchComplete && elapsed - batch.stepStarted >= 30 && <p>{resultCopy.longWait}</p>}
          </div>
        )}

        {jobs.some(job => job.status === 'failed' && portraitFailure(job) === 'reviewRequired') && !processing && (
          <p role="status">{t.reviewRequired}</p>
        )}

        {needsCredits ? (
          <div className="generation-wallet portrait-credit-recovery" ref={creditRecovery} tabIndex={-1}>
            <p role="alert" className="generation-wallet-error">{message}</p>
            <a href="#portrait-plans" className="portrait-button">
              {{ zh: '选择套餐', en: 'Choose a package', fr: 'Choisir une formule', es: 'Elegir paquete' }[language]}
            </a>
          </div>
        ) : error && <p role="alert" className="portrait-error">{message}</p>}

        {failedJobId && !processing && Boolean(gallery?.scenes.length) && (
          <p role="status">
            {{
              zh: '已生成的预览仍在相册中。重试只会处理失败的那一张。',
              en: 'Your existing previews are saved. Retry only processes the failed image.',
              es: 'Tus vistas previas siguen en la galería. Solo se reintentará la imagen fallida.',
              fr: 'Vos aperçus restent dans la galerie. Seule l’image en échec sera relancée.',
            }[language]}
          </p>
        )}

        {failedJobId && !processing && (
          <button type="button" className="portrait-button secondary" onClick={() => void retryFailedJob()}>
            {language === 'zh' ? '重试失败任务' : language === 'es' ? 'Reintentar tarea' : language === 'fr' ? 'Réessayer la tâche' : 'Retry failed task'}
          </button>
        )}

        {Boolean(gallery?.scenes.length) && (
          <div className="portrait-results" id="portrait-results">
            <h2>{t.gallery}</h2>
            <p>{resultCopy.available} {resultCopy.actions}</p>
            <div className="portrait-grid">
              {gallery!.scenes.map(scene => (
                <article key={scene} className={processing ? 'is-generating' : undefined}>
                  <button type="button" className="portrait-image" onClick={() => open(scene)} aria-label={`${t.preview}: ${name(scene)}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageUrl('preview', scene)} alt={name(scene)} />
                  </button>
                  <strong>{name(scene)}</strong>
                  {isUnpaid(scene) ? (
                    <div className="portrait-result-actions">
                      {guest || (unlockIssue?.scene === scene && unlockIssue.reason === 'creditsLogin') ? (
                        <Link className="portrait-button" href={loginUrl}>{resultCopy.signIn}</Link>
                      ) : (
                        <button
                          type="button"
                          className="portrait-button"
                          disabled={Boolean(unlocking) || processing}
                          onClick={() => void unlock(scene)}
                        >
                          {unlocking === scene ? resultCopy.unlocking : resultCopy.unlock}
                        </button>
                      )}
                      {unlockIssue?.scene === scene && (
                        <div className="portrait-unlock-feedback">
                          <p role="alert">{creditErrors[unlockIssue.reason] ?? resultCopy.unlockError}</p>
                          {unlockIssue.reason === 'creditsRequired' && (
                            <a href="#portrait-plans" className="portrait-button">
                              {{ zh: '选择套餐', en: 'Choose a package', fr: 'Choisir une formule', es: 'Elegir paquete' }[language]}
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <span>{t.paid}</span>
                      <a href={imageUrl('download', scene)} onClick={() => trackEvent('download_image', { locale, language, scene })}>
                        {t.download}
                      </a>
                      <button type="button" onClick={() => open(scene, true)}>{t.print}</button>
                      <Link href={`/${locale}/tools/hand-drawn-photo/?portrait=${scene}`}>
                        {language === 'zh' ? '做成手绘' : 'Make an illustration'}
                      </Link>
                      <Link href={`/${locale}/tools/pet-photo/?portrait=${scene}`}>
                        {language === 'zh' ? '制作相框 / PDF' : 'Create a frame / PDF'}
                      </Link>
                    </>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {gallery?.signedIn ? (
        <GenerationWallet locale={locale} language={language} generating={processing || Boolean(unlocking)} />
      ) : (
        <PortraitPlans language={language} />
      )}

      <PortraitRounds
        locale={locale}
        ready={Boolean(gallery) && !guest}
        complete={(gallery?.scenes.length ?? 0) >= previewLimit}
        busy={processing}
      />

      {gallery && (
        <div className="portrait-legal">
          <button type="button" disabled={processing} onClick={() => void deleteGallery()}>
            {language === 'zh' ? '删除我的数据' : 'Delete my data'}
          </button>
        </div>
      )}

      <dialog
        ref={dialog}
        className={modal?.print ? 'portrait-dialog portrait-print' : 'portrait-dialog'}
        onClose={() => setModal(undefined)}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      >
        {modal && (
          <div>
            <header>
              <h2>{name(modal.scene)}</h2>
              <button type="button" onClick={() => dialog.current?.close()}>{t.close}</button>
            </header>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl(modal.print ? 'print' : 'preview', modal.scene)}
              alt={name(modal.scene)}
              onLoad={() => setPrintReady(true)}
            />
            {modal.print && (
              <div className="portrait-print-options">
                <p className="portrait-dedication">{dedication}</p>
                <label>
                  {t.dedication}{' '}
                  <input value={dedication} maxLength={75} onChange={event => setDedication(event.target.value)} />
                </label>
                <button className="portrait-button" type="button" disabled={!printReady} onClick={() => window.print()}>
                  {t.print}
                </button>
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
