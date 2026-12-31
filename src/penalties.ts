// Ceza türleri. Görev havuzu yalnızca TV'de gerekir (data/penalties.json); telefon paketi büyümesin diye burada yüklenmez.
export const PENALTY_MODES = { off: 'Kapalı', shot: 'Shot', confess: 'Görev', mix: 'Karışık' } as const;
export type PenaltyMode = keyof typeof PENALTY_MODES;
export const isPenaltyMode = (v: string): v is PenaltyMode => Object.hasOwn(PENALTY_MODES, v);
