'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Star, Lightbulb } from 'lucide-react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { getArchetypeReasoning, TRAITS, TRAIT_META, ASSESSMENT_QUESTIONS, Trait } from '@/data/gaplessData';
import { TraitIcon } from '@/components/ui/AppIcons';

interface Props {
  dominantTrait: string;
  traitScores: Record<string, number>;
  // Optional key traits from AI insight, if any
  keyTraits?: string[];
  hideTitle?: boolean;
  isPreviewMode?: boolean;
  feedback?: ReactNode;
}

export function ArchetypeReasoningBlock({ dominantTrait, traitScores, keyTraits, hideTitle, isPreviewMode = false, feedback }: Props) {
  const [chartReady, setChartReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const radarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setChartReady(true), 300);
    return () => clearTimeout(t);
  }, []);

  const meta = TRAIT_META[dominantTrait as Trait];
  const maxScore = ASSESSMENT_QUESTIONS.length;
  const archetypeReasoning = getArchetypeReasoning(traitScores);
  
  const traitRadarData = useMemo(() => {
    return TRAITS.map(t => ({ trait: t, value: traitScores[t] || 0 }));
  }, [traitScores]);

  useGSAP(() => {
    if (!containerRef.current) return;

    // Header entrance
    gsap.fromTo(
      '.archetype-header',
      { opacity: 0, y: -20 },
      { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }
    );

    // Left & right card entrance
    gsap.fromTo(
      '.archetype-left-card',
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 0.6, delay: 0.1, ease: 'power2.out' }
    );

    gsap.fromTo(
      '.archetype-right-card',
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 0.6, delay: 0.2, ease: 'power2.out' }
    );

    // Progress bars
    const bars = containerRef.current.querySelectorAll<HTMLElement>('.trait-score-bar');
    bars.forEach((bar) => {
      const targetWidth = bar.dataset.targetWidth || '0%';
      gsap.fromTo(
        bar,
        { width: '0%' },
        { width: targetWidth, duration: 0.8, delay: 0.3, ease: 'power2.out' }
      );
    });

    // Key traits
    const keyTraitsEl = containerRef.current.querySelector('.key-traits-container');
    if (keyTraitsEl) {
      gsap.fromTo(
        keyTraitsEl,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.5, delay: 1, ease: 'power2.out' }
      );
    }
  }, { scope: containerRef });

  useGSAP(() => {
    if (!radarRef.current) return;
    if (chartReady) {
      gsap.fromTo(
        radarRef.current,
        { opacity: 0, scale: 0.7 },
        { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.5)' }
      );
    }
  }, [chartReady]);

  if (!meta) return null;

  return (
    <div ref={containerRef} className="mb-12">
      {/* ── Header ── */}
      <div className="archetype-header text-center mb-12">
        {!hideTitle && (
          <>
            {meta.image ? (
              <div className="w-28 h-28 mx-auto mb-3 relative flex items-center justify-center">
                <Image
                  src={meta.image}
                  alt={dominantTrait}
                  width={112}
                  height={112}
                  className="w-full h-full object-contain drop-shadow-md"
                  priority
                />
              </div>
            ) : (
              <div
                className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-xs"
                style={{
                  backgroundColor: `${meta.color}15`,
                  color: meta.color,
                  border: `1px solid ${meta.color}30`,
                }}
              >
                <TraitIcon trait={dominantTrait} className="w-8 h-8" strokeWidth={2} />
              </div>
            )}
            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-4"
              style={{
                background: `${meta.color}10`,
                border: `1px solid ${meta.color}30`,
              }}
            >
              <Star size={14} style={{ color: meta.color }} />
              <span className="text-xs font-semibold" style={{ color: meta.color }}>
                {isPreviewMode ? 'MODE SIMULASI — belum dibayar' : 'Hasilmu Sudah Siap'}
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-3">
              Kamu Adalah{' '}
              <span style={{ color: meta.color }}>{dominantTrait}</span>
            </h1>
            <p className="text-lg text-gray-500 max-w-xl mx-auto leading-relaxed mb-6">
              {meta.description}
            </p>
          </>
        )}
        
        <div className="max-w-2xl mx-auto bg-white/60 p-6 rounded-2xl border border-white/50 text-left shadow-sm">
          <div className="flex items-start gap-3">
            <Lightbulb className="w-5 h-5 mt-1 shrink-0" style={{ color: meta.color }} />
            <p className="text-sm md:text-base text-gray-700 leading-relaxed font-medium">
              <span className="font-bold text-slate-900 block mb-1">Mengapa kamu mendapat hasil ini?</span>
              {archetypeReasoning}
            </p>
          </div>
        </div>
      </div>

      {/* ── Two Column: Trait Breakdown + Radar ── */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left — Trait Breakdown */}
        <div className="archetype-left-card glass-card p-8">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Rincian Trait</h2>
          <div className="space-y-5">
            {TRAITS.map((trait) => {
              const score = traitScores[trait] || 0;
              const pct = Math.round((score / maxScore) * 100);
              const tMeta = TRAIT_META[trait];
              const isDominant = trait === dominantTrait;
              return (
                <div key={trait}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      {tMeta.image ? (
                        <div className="w-6 h-6 rounded-md overflow-hidden bg-slate-100 shrink-0 border border-slate-200/80 flex items-center justify-center">
                          <Image
                            src={tMeta.image}
                            alt={trait}
                            width={24}
                            height={24}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      ) : (
                        <TraitIcon
                          trait={trait}
                          className="w-4 h-4 shrink-0"
                          style={{ color: isDominant ? tMeta.color : '#64748b' }}
                        />
                      )}
                      <span
                        className="text-sm font-semibold"
                        style={{ color: isDominant ? tMeta.color : '#64748b' }}
                      >
                        {trait}
                      </span>
                      {isDominant && (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{
                            background: `${tMeta.color}15`,
                            color: tMeta.color,
                          }}
                        >
                          DOMINAN
                        </span>
                      )}
                    </div>
                    <span className="text-sm text-gray-400">
                      {score}/{maxScore} ({pct}%)
                    </span>
                  </div>
                  <div className="score-bar-track overflow-hidden bg-slate-100 rounded-full h-2">
                    <div
                      className="trait-score-bar"
                      data-target-width={`${pct}%`}
                      style={{
                        height: '100%',
                        borderRadius: 99,
                        background: tMeta.color,
                        width: '0%',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right — Radar Chart */}
        <div className="archetype-right-card glass-card p-8 flex flex-col items-center">
          <h2 className="text-xl font-bold text-slate-900 mb-2 self-start">Radar Trait</h2>
          <p className="text-xs text-gray-500 mb-6 self-start">
            Distribusi kepribadianmu di 4 dimensi
          </p>
          <div
            ref={radarRef}
            className="w-full"
            style={{ maxWidth: 360, aspectRatio: '1', opacity: 0 }}
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={traitRadarData}>
                <PolarGrid stroke="rgba(0,0,0,0.08)" />
                <PolarAngleAxis
                  dataKey="trait"
                  tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, maxScore]}
                  tick={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: 12,
                    color: '#1e293b',
                    fontSize: 13,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  }}
                />
                <Radar
                  name="Score"
                  dataKey="value"
                  stroke={meta.color}
                  strokeWidth={2.5}
                  fill={meta.color}
                  fillOpacity={0.2}
                  dot={{
                    r: 5,
                    fill: meta.color,
                    stroke: '#fff',
                    strokeWidth: 1.5,
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Key Traits badges */}
          {keyTraits && keyTraits.length > 0 && (
            <div
              className="key-traits-container mt-4 w-full p-4 rounded-xl"
              style={{
                background: `${meta.color}08`,
                border: `1px solid ${meta.color}20`,
                opacity: 0,
              }}
            >
              <p className="text-xs text-gray-500 mb-2">Sifat Utama (Key Traits)</p>
              <div className="flex flex-wrap gap-2">
                {keyTraits.map((t) => (
                  <span
                    key={t}
                    className="text-xs font-semibold px-2.5 py-1 rounded-full"
                    style={{
                      background: `${meta.color}12`,
                      color: meta.color,
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      {feedback && <div className="mt-8">{feedback}</div>}
    </div>
  );
}
