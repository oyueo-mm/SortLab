/** What a growth rate means for someone who has never read one. */
export function growthInWords(complexity) {
  if (!complexity) return '';
  if (/~|,/.test(complexity)) return '';
  if (/!|초다항|∞|\^n|무한/.test(complexity)) return '조금만 커져도 끝나지 않습니다';
  if (/n² log/.test(complexity)) return '값이 2배면 일은 4배 넘게';
  if (/n²|n\^2(?!\.)/.test(complexity)) return '값이 2배면 일은 4배';
  if (/n\^2\.71/.test(complexity)) return '값이 2배면 일은 6배 넘게';
  if (/log² ?n|log²/.test(complexity)) return '값이 2배면 일은 2.5배쯤';
  if (/n log|log n/.test(complexity)) return '값이 2배면 일은 2배 남짓';
  if (/^O\((n|n ?\+ ?[kr]|d ?n|d\(n ?\+ ?[kb]\))\)/.test(complexity)) return '값이 2배면 일도 2배';
  return '';
}
