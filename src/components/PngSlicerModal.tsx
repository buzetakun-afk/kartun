import { useState } from 'react';
import { X, Scissors } from 'lucide-react';
import type { PuppetSliceRegion } from '../types';

interface PngSlicerModalProps {
  imageDataUrl: string;
  characterName: string;
  onClose: () => void;
  onApplySlices: (slices: PuppetSliceRegion[]) => void;
  onUseWholeImage: () => void;
}

const DEFAULT_SLICES: PuppetSliceRegion[] = [
  { part: 'head', x: 0.28, y: 0.02, w: 0.44, h: 0.32 },
  { part: 'torso', x: 0.26, y: 0.32, w: 0.48, h: 0.34 },
  { part: 'leftArm', x: 0.05, y: 0.32, w: 0.22, h: 0.34 },
  { part: 'rightArm', x: 0.73, y: 0.32, w: 0.22, h: 0.34 },
  { part: 'leftLeg', x: 0.26, y: 0.65, w: 0.23, h: 0.33 },
  { part: 'rightLeg', x: 0.51, y: 0.65, w: 0.23, h: 0.33 },
];

const PART_COLORS: Record<PuppetSliceRegion['part'], string> = {
  head: '#fbbf24',
  torso: '#f97316',
  leftArm: '#38bdf8',
  rightArm: '#0ea5e9',
  leftLeg: '#34d399',
  rightLeg: '#10b981',
};

const PART_LABELS: Record<PuppetSliceRegion['part'], string> = {
  head: 'Kepala',
  torso: 'Badan',
  leftArm: 'Lengan Kiri',
  rightArm: 'Lengan Kanan',
  leftLeg: 'Kaki Kiri',
  rightLeg: 'Kaki Kanan',
};

export function PngSlicerModal({
  imageDataUrl,
  characterName,
  onClose,
  onApplySlices,
  onUseWholeImage,
}: PngSlicerModalProps) {
  const [slices, setSlices] = useState<PuppetSliceRegion[]>(DEFAULT_SLICES);
  const [activePart, setActivePart] = useState<PuppetSliceRegion['part']>('head');

  const activeSlice = slices.find((s) => s.part === activePart) ?? slices[0];

  const updateActive = (patch: Partial<PuppetSliceRegion>) => {
    setSlices((prev) =>
      prev.map((s) => (s.part === activePart ? { ...s, ...patch } : s)),
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#2e3545] bg-[#161922] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#262c3a] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Scissors className="h-4 w-4 text-[#e86343]" />
            <h2 className="text-sm font-semibold text-white">
              Potong Region PNG — {characterName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9ca3af] transition hover:bg-[#242938] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 gap-5 overflow-auto p-5 md:grid-cols-[1fr_240px]">
          <div className="studio-checker relative mx-auto flex aspect-[3/4] w-full max-w-[340px] items-center justify-center overflow-hidden rounded-xl border border-[#2a303e]">
            <img
              src={imageDataUrl}
              alt={characterName}
              className="h-full w-full object-contain"
              draggable={false}
            />
            {slices.map((s) => (
              <button
                key={s.part}
                type="button"
                onClick={() => setActivePart(s.part)}
                style={{
                  left: `${s.x * 100}%`,
                  top: `${s.y * 100}%`,
                  width: `${s.w * 100}%`,
                  height: `${s.h * 100}%`,
                  borderColor: PART_COLORS[s.part],
                  backgroundColor: activePart === s.part ? `${PART_COLORS[s.part]}28` : 'transparent',
                }}
                className="absolute border-2 transition"
              >
                <span
                  style={{ backgroundColor: PART_COLORS[s.part] }}
                  className="absolute left-0 top-0 px-1 py-0.5 text-[9px] font-bold text-[#111318]"
                >
                  {PART_LABELS[s.part]}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <div className="text-xs font-medium text-[#9ca3af]">Pilih Bagian Rig</div>
            <div className="grid grid-cols-2 gap-1.5">
              {slices.map((s) => (
                <button
                  key={s.part}
                  type="button"
                  onClick={() => setActivePart(s.part)}
                  className={`rounded-lg border px-2 py-1.5 text-left text-xs font-medium transition ${
                    activePart === s.part
                      ? 'border-[#e86343] bg-[#e86343]/15 text-white'
                      : 'border-[#2b3140] bg-[#1d212d] text-[#cbd5e1] hover:border-[#414a60]'
                  }`}
                >
                  {PART_LABELS[s.part]}
                </button>
              ))}
            </div>

            <div className="mt-2 space-y-2.5 rounded-xl border border-[#282e3d] bg-[#12151c] p-3">
              {(['x', 'y', 'w', 'h'] as const).map((field) => (
                <label key={field} className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-[#9ca3af]">
                    <span>{field.toUpperCase()}</span>
                    <span className="font-mono text-[#e5e7eb]">{Math.round(activeSlice[field] * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={field === 'w' || field === 'h' ? 1 : 0.95}
                    step={0.01}
                    value={activeSlice[field]}
                    onChange={(e) => updateActive({ [field]: Number(e.target.value) })}
                    className="w-full accent-[#e86343]"
                  />
                </label>
              ))}
            </div>

            <div className="mt-auto flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => onApplySlices(slices)}
                className="w-full rounded-lg bg-[#e86343] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#d85435]"
              >
                Terapkan Potongan Rig
              </button>
              <button
                type="button"
                onClick={onUseWholeImage}
                className="w-full rounded-lg border border-[#32394a] bg-[#1d222e] px-3 py-2 text-xs font-medium text-[#d1d5db] transition hover:bg-[#272d3d]"
              >
                Pakai PNG Utuh
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
