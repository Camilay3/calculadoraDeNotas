export interface Choice {
	name: 'Quarta prova' | 'N2' | 'AF';
	description: string;
}

export interface MediaOption {
	name: string;
	description: string;
	media: number;
}

export const notasPorEtapa = {
	'Média das duas notas': { n1: 2, n2: 2 },
	'Repetir a maior nota': { n1: 2, n2: 2 },
	'Uma nota por etapa': { n1: 1, n2: 1 },
	'Uma nota só na N2': { n1: 2, n2: 1 },
} as const;

export type RegraNotas = keyof typeof notasPorEtapa;

export interface IAF {
	max: number | null,
	min: number | null,
	mediaMax: number | null,
	mediaMin: number | null,
	precisa: number | null,
	isMax: boolean,
	isMin: boolean,
}

export interface INotas {
	p1: number,
	p2: number,
	p3: number,
	p4: number,
}

export interface IResultado {
	titulo: string,
	detalhe?: string[],
}
