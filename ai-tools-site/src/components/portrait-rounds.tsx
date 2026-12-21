'use client';

import { useEffect, useState } from 'react';

type Status = { current: string; rounds: string[] };
const api = '/api/pet-portrait/rounds';

export default function PortraitRounds({
  locale,
  ready,
  complete,
  busy,
}: {
  locale: 'en' | 'zh';
  ready: boolean;
  complete: boolean;
  busy: boolean;
}) {
  const zh = locale === 'zh';
  const [status, setStatus] = useState<Status>();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  async function action(body: Record<string, unknown>) {
    const response = await fetch(api, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }

  useEffect(() => {
    if (!ready) return;
    let active = true;
    void (async () => {
      try {
        const response = await fetch(api, { cache: 'no-store' });
        if (!response.ok) throw new Error('unavailable');
        const data = await response.json();
        if (active) setStatus(data);
      } catch {
        if (active) {
          setError(zh ? '相册历史暂时无法读取，请稍后刷新。' : 'Gallery history is temporarily unavailable.');
        }
      }
    })();
    return () => { active = false; };
  }, [ready, zh]);

  async function run(body: Record<string, unknown>) {
    if (working || busy) return;
    setWorking(true);
    setError('');
    try {
      const result = await action(body);
      if (result.url) location.assign(result.url);
      else location.reload();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : '';
      setError(
        message === 'creditsRequired'
          ? (zh ? '请先选择原片套餐。' : 'Choose a portrait package to continue.')
          : message === 'creditsLogin'
            ? (zh ? '请先登录账户。' : 'Sign in to continue.')
            : (zh ? '操作未完成，请稍后重试。' : 'Could not complete this action. Please try later.')
      );
      setWorking(false);
    }
  }

  if (!ready) return null;
  if (!complete && !(status && status.rounds.length > 1) && !error) return null;

  return (
    <section className="portrait-round-panel" aria-label={zh ? '肖像历史' : 'Portrait history'}>
      <h2>{zh ? '肖像历史' : 'Portrait history'}</h2>
      {complete && (
        <button className="portrait-button" disabled={busy || working} onClick={() => void run({ action: 'start' })}>
          {zh ? '开始新的相册批次' : 'Start a new gallery batch'}
        </button>
      )}
      {status && status.rounds.length > 1 && (
        <label>
          {zh ? '查看历史批次' : 'Previous batches'}{' '}
          <select disabled={working || busy} value={status.current} onChange={e => void run({ action: 'switch', id: e.target.value })}>
            {status.rounds.map((id, index) => (
              <option key={id} value={id}>{index + 1}</option>
            ))}
          </select>
        </label>
      )}
      {working && <progress aria-label={zh ? '正在处理' : 'Working'} />}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
