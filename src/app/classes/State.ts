import { IAF, INotas } from "../interfaces/interfaces";

export class State {
	media: number = 7;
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
	atribuido: boolean = false;

	get mediaMinimaAprovacao() { return this.media - 0.05; }

	resetarEstado() {
		this.aprovado = false;
		this.atribuido = false;
		this.af.precisa = null;
		this.mediaN2 = null;
		this.mediaFinal = null;
	}

	atribuirNotas(notes: number[]) {
		this.notas.p1 = notes[0] ?? 0;
		this.notas.p2 = notes[1] ?? 0;
		this.notas.p3 = notes[2] ?? 0;
		this.notas.p4 = notes[3] ?? 0;
		this.atribuido = true;
	}

	calcularMedias() {
		const n = this.notas;
		this.mediaN1 = (n.p1 + n.p2) / 2;
		this.mediaN2 = (n.p3 + n.p4) / 2;
		this.mediaFinal = (2 * this.mediaN1 + 3 * this.mediaN2) / 5;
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

	aplicarPontos(points: boolean[]) {
		const [b1, b2, b3, b4] = points;
		const n = this.notas;

		/* Pontuações */
		if (b1) [n.p1, n.p2] = this.aplicarMenor(n.p1, n.p2); // Um ponto na menor nota da N1
		if (b3) [n.p1, n.p2] = this.distribuirMedia(n.p1, n.p2); // Um ponto na média da N1

		if (b2) [n.p3, n.p4] = this.aplicarMenor(n.p3, n.p4); // Um ponto na menor nota da N2
		if (b4) [n.p3, n.p4] = this.distribuirMedia(n.p3, n.p4); // Um ponto na média da N2

		this.calcularMedias();
	}

	calcularBonusParaAprovacao() {
		const mediaMax = this.af.mediaMax;
		if (mediaMax === null || mediaMax >= this.mediaMinimaAprovacao) return null;

		const falta = (this.mediaMinimaAprovacao - mediaMax) * 5;
		const { p1, p2, p3 } = this.notas;
		for (const [prova, nota, peso] of [[3, p3, 1.5], [1, p1, 1], [2, p2, 1]]) {
			const pontos = Math.ceil((falta / peso) * 100 - 1e-9) / 100;
			if (nota + pontos <= 10) return { prova, pontos };
		}

		return null;
	}

	calcularMediaSimulada(isQuartaProvaSelected: boolean) {
		let aux = this.mediaN1 * 2;
		this.af.mediaMax = isQuartaProvaSelected
			? (aux + (((this.notas.p3 + 10) / 2) * 3)) / 5
			: (aux + 30) / 5;

		this.af.isMax = this.af.mediaMax >= 3;
		if (this.af.isMax) this.af.max = 10 - this.af.mediaMax;

		this.af.mediaMin = isQuartaProvaSelected
			? (aux + ((this.notas.p3 / 2) * 3)) / 5
			: aux / 5;

		this.af.isMin = this.af.mediaMin >= 3;
		if (this.af.isMin) {
			this.af.min = 10 - this.af.mediaMin;

		} else {
			this.af.precisa = isQuartaProvaSelected
				? (((15 - aux) / 3) * 2) - this.notas.p3
				: (15 - aux) / 3;
		}
	}
}
