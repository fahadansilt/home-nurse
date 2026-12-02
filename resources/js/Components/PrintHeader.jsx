import React from 'react';

export function PrintHeader({ title, meta, summaryItems = [] }) {
    const printedOn = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });

    return (
        <div className="hidden print:block mb-5 pb-3.5 border-b-2 border-slate-900 break-inside-avoid">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h2 className="text-lg font-black tracking-tight text-slate-900">
                        KARUTHAL CARE HOME NURSE SERVICE
                    </h2>
                    <p className="text-[11px] text-slate-700 mt-0.5">
                        Near Kalamassery Medical College, Ernakulam &bull; Ph: 97474 06384
                    </p>
                </div>
                <div className="text-right text-[11px] leading-snug">
                    <p className="font-bold uppercase tracking-wider text-slate-900">{title}</p>
                    <p className="text-slate-600 mt-0.5">
                        {meta ? `${meta} • ` : ''}Printed: {printedOn}
                    </p>
                </div>
            </div>

            {summaryItems.length > 0 && (
                <div
                    className="grid gap-2.5 mt-3.5 pt-3 border-t border-slate-300"
                    style={{ gridTemplateColumns: `repeat(${summaryItems.length}, minmax(0, 1fr))` }}
                >
                    {summaryItems.map((item) => (
                        <div
                            key={item.label}
                            className="border border-slate-300 rounded px-2.5 py-1.5 bg-slate-50/60"
                        >
                            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                                {item.label}
                            </span>
                            <strong className="text-xs font-black text-slate-900 block mt-0.5">
                                {item.value}
                            </strong>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
