import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { contentByLocale } from '@/data/site-content';
import ToolDirectory from '@/components/tool-directory';
export default async function Page({params}:{params:Promise<{locale:string}>}){const {locale}=await params;if(!isLocale(locale))notFound();return <ToolDirectory locale={locale} copy={contentByLocale[locale]} query=""/>;}
