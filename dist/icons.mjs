const paths={
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 neuron:'<circle cx="5" cy="5" r="2.7"/><circle cx="5" cy="19" r="2.7"/><circle cx="18" cy="12" r="4"/><path d="m7.5 6.5 7 4m-7 7 7-4"/>',
 gradient:'<path d="M2 4Q12 38 22 4M4 16l9-10"/><circle cx="7" cy="13" r="2.5" fill="currentColor"/>',
 cnn:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/><path d="M9 9h6v6H9z" fill="currentColor"/>',
 tokens:'<rect x="2" y="5" width="20" height="5" rx="1.5"/><rect x="2" y="14" width="20" height="5" rx="1.5"/><path d="M9 5v5m6-5v5m-6 4v5m6-5v5"/>',
 tune:'<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',

 flask:'<path d="M9 3h6M10 3v6L4 19a1.5 1.5 0 0 0 1.4 2h13.2a1.5 1.5 0 0 0 1.4-2L14 9V3M8 13h8"/>',
 line:'<path d="M3 3v18h18M7 15 18 4m-4 0h4v4"/>',
 box:'<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12M3 7l9 5 9-5M7.5 4.5l9 5"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.4 2.65Q12 12.4 12 14m0 3h.01"/>',
 moon:'<path d="M20.8 13.4A9 9 0 0 1 10.6 3.2a9 9 0 1 0 10.2 10.2Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 reset:'<path d="M3 4v6h6M3.6 9a8.5 8.5 0 1 1 .9 8"/>',
 split:'<rect x="2.8" y="4" width="7.4" height="16" rx="1.5"/><rect x="13.8" y="4" width="7.4" height="16" rx="1.5"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',
 minus:'<path d="M5 12h14"/>',
 layers:'<path d="m2 7 10-5 10 5-10 5-10-5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9h.01"/>',
 expand:'<path d="M9 4H4v5M15 4h5v5M9 20H4v-5m11 5h5v-5"/>',
 next:'<path d="m9 6 6 6-6 6"/>',
 play:'<path d="M6.5 4.2 Q6.5 2.7 8 3.4l12 7.6q1.5 1 0 2L8 20.6q-1.5.8-1.5-.8Z" stroke="none" fill="currentColor"/>',
 pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
 target:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.4"/><circle cx="12" cy="12" r="1.25"/>',
 loss:'<path d="M3 4v16h18M6 8l5 5 3-3 6 6m0-4v4h-4"/>',
 fn:'<path d="M2 12h20M12 2v20" opacity=".55"/><path d="M2 20c11 0 9-16 20-16" stroke-width="2.4"/>',
 bulb:'<path d="M9 18h6m-5 3h4M9 15.5C9 13 5.5 12 5.5 8.3a6.5 6.5 0 0 1 13 0C18.5 12 15 13 15 15.5Z"/>',
 close:'<path d="M6 6l12 12M6 18 18 6"/>',
 cursor:'<path d="m3 3 7 18 2.5-8.5L21 10Z"/>'
}
export const svg=k=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>'
export function icons(root=document){
  root.querySelectorAll('i[data-i]:empty').forEach(el=>el.innerHTML=svg(el.dataset.i))
}
export function curveIcon(k){
  const paths={
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 neuron:'<circle cx="5" cy="5" r="2.7"/><circle cx="5" cy="19" r="2.7"/><circle cx="18" cy="12" r="4"/><path d="m7.5 6.5 7 4m-7 7 7-4"/>',
 gradient:'<path d="M2 4Q12 38 22 4M4 16l9-10"/><circle cx="7" cy="13" r="2.5" fill="currentColor"/>',
 cnn:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/><path d="M9 9h6v6H9z" fill="currentColor"/>',
 tokens:'<rect x="2" y="5" width="20" height="5" rx="1.5"/><rect x="2" y="14" width="20" height="5" rx="1.5"/><path d="M9 5v5m6-5v5m-6 4v5m6-5v5"/>',
 tune:'<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
linear:'M3 21 21 3',relu:'M2 18H10L21 4',tanh:'M2 20C9 20 9 18 12 12S15 4 22 4',sigmoid:'M2 18C9 18 9 17.4 12 12S15 6 22 6'}
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="'+(k==='sigmoid'?'M2 21H22M12 2V22':k==='relu'?'M2 18H22M10 2V22':'M2 12H22M12 2V22')+'" opacity=".35"/><path d="'+paths[k]+'" stroke-width="2.2" stroke-linejoin="round"/></svg>'
}
