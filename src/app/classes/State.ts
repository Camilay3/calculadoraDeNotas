import { IAF, INotas, RegraNotas, notasPorEtapa } from "../interfaces/interfaces";

export class State {
	media: number = 7;
	regraNotas: RegraNotas = 'Média das duas notas';
	nota: number | null = null;
	mediaN1: number = 0;
	mediaN2: number | null = null;
	mediaFinal: number | null = null;
	aprovado: boolean = false;
	af: IAF = {
		max: null,
		min: null,
		mediaMax: null,
		mediaMin: null,
		precisa: null,
		isMax: false,
		isMin: false,
	};
	notas: INotas = { p1: 0, p2: 0, p3: 0, p4: 0 };
	private notasInformadas: INotas = { ...this.notas };
	private pontos: boolean[] = [];
	atribuido: boolean = false;

	get mediaMinimaAprovacao() { return this.media - 0.05; }
	get repeteMaiorNota() { return this.regraNotas === 'Repetir a maior nota'; }
	get pontosAplicados(): readonly boolean[] { return this.pontos; }

	resetarEstado() {
		this.aprovado = false;
		this.atribuido = false;
		this.af.precisa = null;
		this.mediaN2 = null;
		this.mediaFinal = null;
	}

	atribuirNotas(notes: readonly (number | null)[]): void {
		const { n1, n2 } = notasPorEtapa[this.regraNotas];
		this.notas.p1 = notes[0] ?? 0;
		this.notas.p2 = n1 === 1 ? 0 : notes[1] ?? 0;
		this.notas.p3 = notes[2] ?? 0;
		this.notas.p4 = n2 === 1 ? 0 : notes[3] ?? 0;
		this.notasInformadas = { ...this.notas };
		this.atribuido = true;
	}

	calcularMedias() {
		const n = this.notas;
		const { n1, n2 } = notasPorEtapa[this.regraNotas];
		this.mediaN1 = (n.p1 + n.p2) / n1;
		this.mediaN2 = (n.p3 + n.p4) / n2;
		this.mediaFinal = this.calcularMediaFinal(this.mediaN1, this.mediaN2);
	}

	private calcularMediaFinal(n1: number, n2: number) {
		return (2 * n1 + 3 * n2) / 5;
	}

	distribuirMedia(n1: number, n2: number): [number, number] {
		let notaMaior = Math.max(n2, n1);
		let notaMenor = Math.min(n2, n1);

		const podeReceber = Math.min(1, 10 - notaMaior);
		notaMaior = this.ponto(notaMaior, podeReceber);
		notaMenor = this.ponto(notaMenor, (2 - podeReceber));

		return [notaMaior, notaMenor];
	}

	ponto = (x: number, qnt: number = 1): number => Math.min(x + qnt, 10);
	aplicarMenor = (a: number, b: number): [number, number] => (a > b) ? [a, this.ponto(b)] : [this.ponto(a), b];

	private ajustarNotasDaEtapa(a: number, b: number, quantidade: number, pontoNaMenor: boolean, pontoNaMedia: boolean): [number, number] {
		if (quantidade === 1) return [this.ponto(a, Number(!!pontoNaMenor) + Number(!!pontoNaMedia)), 0];
		if (pontoNaMenor) [a, b] = this.aplicarMenor(a, b);
		if (pontoNaMedia) [a, b] = this.distribuirMedia(a, b);
		if (this.repeteMaiorNota) {
			const maior = Math.max(a, b);
			return [maior, maior];
		}
		return [a, b];
	}

	aplicarPontos(points: readonly (boolean | null)[]): void {
		this.pontos = points.map(Boolean);
		/* Pontuações */
		const [
			b1, // Um ponto na menor nota da N1
			b2, // Um ponto na menor nota da N2
			b3, // Um ponto na média da N1
			b4, // Um ponto na média da N2
		] = this.pontos;
		const n = this.notas;
		const { n1, n2 } = notasPorEtapa[this.regraNotas];
		[n.p1, n.p2] = this.ajustarNotasDaEtapa(n.p1, n.p2, n1, b1, b3);
		[n.p3, n.p4] = this.ajustarNotasDaEtapa(n.p3, n.p4, n2, b2, b4);
		this.calcularMedias();
	}

	private projetarMediaFinal({ p1, p2, p3, p4 }: INotas) {
		const [b1, b2, b3, b4] = this.pontos;
		const { n1, n2 } = notasPorEtapa[this.regraNotas];
		const [a, b] = this.ajustarNotasDaEtapa(p1, p2, n1, b1, b3);
		const [c, d] = this.ajustarNotasDaEtapa(p3, p4, n2, b2, b4);
		return this.calcularMediaFinal((a + b) / n1, (c + d) / n2);
	}

	private menorValor(limite: number, atingeMeta: (valor: number) => boolean) {
		let inicio = 0;
		let fim = limite + 1;
		while (inicio < fim) {
			const meio = Math.floor((inicio + fim) / 2);
			if (atingeMeta(meio)) fim = meio;
			else inicio = meio + 1;
		}
		return inicio <= limite ? inicio : null;
	}

	calcularNotaProjetada(prova: 'p3' | 'p4', meta: number) {
		const decimos = this.menorValor(100, valor =>
			this.projetarMediaFinal({ ...this.notasInformadas, [prova]: valor / 10 }) >= meta - 1e-9);
		return decimos === null ? null : decimos / 10;
	}

	calcularBonusParaAprovacao() {
		const mediaMax = this.af.mediaMax;
		if (mediaMax === null || mediaMax >= this.mediaMinimaAprovacao) return null;
		if (this.repeteMaiorNota) {
			const notas = { ...this.notasInformadas, p4: 10 };
			let bonus: { prova: number; pontos: number } | null = null;
			for (const [campo, prova] of [['p3', 3], ['p1', 1], ['p2', 2]] as const) {
				const limite = Math.floor((10 - notas[campo]) * 100 + 1e-9);
				const centesimos = this.menorValor(limite, valor =>
					this.projetarMediaFinal({ ...notas, [campo]: notas[campo] + valor / 100 }) >= this.mediaMinimaAprovacao - 1e-9);
				if (centesimos === null) continue;
				const pontos = centesimos / 100;
				if (!bonus || pontos < bonus.pontos) bonus = { prova, pontos };
			}
			return bonus;
		}

		const falta = (this.mediaMinimaAprovacao - mediaMax) * 5;
		const { p1, p2, p3 } = this.notas;
		for (const [prova, nota, peso] of [[3, p3, 1.5], [1, p1, 1], [2, p2, 1]]) {
			const pontos = Math.ceil((falta / peso) * 100 - 1e-9) / 100;
			if (nota + pontos <= 10) return { prova, pontos };
		}

		return null;
	}

	calcularMediaSimulada(isQuartaProvaSelected: boolean): void {
		const { n2 } = notasPorEtapa[this.regraNotas];
		const prova = n2 === 1 ? 'p3' : isQuartaProvaSelected ? 'p4' : null;

		this.af.mediaMax = prova
			? this.projetarMediaFinal({ ...this.notasInformadas, [prova]: 10 })
			: this.calcularMediaFinal(this.mediaN1, 10);
		const mediaMaxArredondada = Math.round((this.af.mediaMax + Number.EPSILON) * 10) / 10;
		this.af.isMax = mediaMaxArredondada >= 3;
		this.af.max = this.af.isMax ? 10 - mediaMaxArredondada : null;

		this.af.mediaMin = prova && (n2 === 1 || this.repeteMaiorNota)
			? this.projetarMediaFinal({ ...this.notasInformadas, [prova]: 0 })
			: this.calcularMediaFinal(this.mediaN1, this.mediaN2 ?? 0);
		const mediaMinArredondada = Math.round((this.af.mediaMin + Number.EPSILON) * 10) / 10;
		this.af.isMin = mediaMinArredondada >= 3;
		this.af.min = this.af.isMin ? 10 - mediaMinArredondada : null;
		if (this.af.isMin) return;

		if (prova && (n2 === 1 || this.repeteMaiorNota)) {
			this.af.precisa = this.calcularNotaProjetada(prova, 3);
		} else {
			const precisaN2 = (15 - this.mediaN1 * 2) / 3;
			const { p3, p4 } = this.notas;
			this.af.precisa = isQuartaProvaSelected
				? precisaN2 * 2 - p3 - p4
				: precisaN2 - (this.mediaN2 ?? 0);
		}
	}
}
