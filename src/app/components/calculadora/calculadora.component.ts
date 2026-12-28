import { Component, DestroyRef, ElementRef, inject, OnInit, ViewChild } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators, FormsModule, FormArray, } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TuiButton, TuiLabel, TuiTextfield, TuiTitle, TuiError, TuiHint, TuiIcon } from '@taiga-ui/core';
import { TuiCheckbox, TuiInputNumber, TuiRadio, TuiRadioList, TuiTooltip } from '@taiga-ui/kit';
import { TuiForm, TuiHeader } from '@taiga-ui/layout';
import { startWith } from 'rxjs';
import { Choice, MediaOption, IResultado, RegraNotas, notasPorEtapa } from '../../interfaces/interfaces';
import { State } from '../../classes/State';

@Component({
	selector: 'app-calculadora',
	standalone: true,
	imports: [
		ReactiveFormsModule, FormsModule, TuiForm, TuiHeader, TuiError, TuiButton, TuiHint, TuiLabel, TuiTextfield, TuiTitle, TuiInputNumber, TuiRadio, TuiRadioList, TuiCheckbox, TuiIcon, TuiTooltip,
	],
	templateUrl: './calculadora.component.html',
})
export class CalculadoraComponent implements OnInit {
	private readonly destroyRef = inject(DestroyRef);
	state: State = new State();
	private lastSnapshotStr: string | null = null;
	get needsRecalculate(): boolean {
		return !!this.result && this.lastSnapshotStr !== JSON.stringify(this.notaForm.getRawValue());
	}
	provaLabel: string = 'Quarta prova';
	calculoAplicado = this.provaLabel;
	result: IResultado | null = null;
	readonly descricoesRegrasNotas = new Map<RegraNotas, string>([
		['Média das duas notas', 'Cálculo padrão'],
		['Repetir a maior nota', 'A maior nota de cada etapa fica na média.'],
		['Uma nota por etapa', 'A nota única de cada etapa vale como média da N1 e da N2.'],
		['Uma nota só na N2', 'A N1 usa a média de duas notas. A N2 usa uma nota única.'],
	]);
	readonly regrasNotas = [...this.descricoesRegrasNotas.keys()];

	readonly choices: Choice[] = [
		{
			name: 'Quarta prova',
			description: 'Calcula quanto você precisará tirar na última prova. Será necessário fornecer a terceira nota',
		},
		{
			name: 'N2',
			description: 'Calcula qual média você precisará na N2',
		},
		{
			name: 'AF',
			description: 'Calcula qual nota você precisará tirar na AF. Será necessário fornecer todas as notas',
		},
	];
	readonly choicesNotaUnica = this.choices.slice(1);

	readonly points: string[] = [
		'Um ponto na menor nota da N1',
		'Um ponto na menor nota da N2',
		'Um ponto na média da N1',
		'Um ponto na média da N2'
	];

	readonly medias: MediaOption[] = [
		{ name: 'Padrão', description: 'Calcula a média como 7', media: 7 },
		{ name: 'Conceito B', description: 'Calcula a média como 6', media: 6 },
		{ name: 'Conceito C', description: 'Calcula a média como 5', media: 5 },
	];

	readonly notaForm = new FormGroup({
		regraNotas: new FormControl<RegraNotas>(this.regrasNotas[0], { nonNullable: true }),
		primeiraNota: new FormControl<number | null>(null, [Validators.required, Validators.min(0), Validators.max(10)]),
		segundaNota: new FormControl<number | null>(null, [Validators.required, Validators.min(0), Validators.max(10)]),
		terceiraNota: new FormControl<number | null>(null),
		quartaNota: new FormControl<number | null>(null),

		notaEsperada: new FormControl<Choice | null>(this.choices[0], Validators.required),
		mediaEsperada: new FormControl<MediaOption | null>(this.medias[0]),

		points: new FormArray(this.points.map(() => new FormControl(false))),
	});

	ngOnInit() {
		this.notaForm.controls.notaEsperada.valueChanges
			.pipe(startWith(this.notaForm.controls.notaEsperada.value), takeUntilDestroyed(this.destroyRef))
			.subscribe(v => {
				this.provaLabel = v?.name ?? 'Quarta prova';
				this.updateValidators();
			});
		this.notaForm.controls.regraNotas.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
			if (this.notaUnicaN2 && this.isQuartaProvaSelected) {
				const media = this.notaForm.controls.mediaEsperada;
				const mediaEscolhida = media.value;
				this.notaForm.controls.notaEsperada.setValue(this.choices[1]);
				media.setValue(mediaEscolhida, { emitEvent: false });
			} else {
				this.updateValidators(false);
			}
		});
	}

	get pointsArray(): FormArray<FormControl<boolean | null>> { return this.notaForm.controls.points; }
	get isQuartaProvaSelected() { return this.notaForm.controls.notaEsperada.value?.name === 'Quarta prova'; }
	get isAFSelected() { return this.notaForm.controls.notaEsperada.value?.name === 'AF'; }
	get notaUnicaN1() { return notasPorEtapa[this.notaForm.controls.regraNotas.value].n1 === 1; }
	get notaUnicaN2() { return notasPorEtapa[this.notaForm.controls.regraNotas.value].n2 === 1; }

	rotuloBonificacao(indice: number, regra: RegraNotas) {
		const { n1, n2 } = notasPorEtapa[regra];
		if (indice === 0 && n1 === 1) return 'Um ponto na nota da N1';
		if (indice === 1 && n2 === 1) return 'Um ponto na nota da N2';
		return this.points[indice];
	}

	getClassColor(nota: number): string {
		if (this.isAFSelected) this.state.media = 7;
		if (nota < 0) return 'text-neutral-500';
		if (nota < 3) return 'text-red-500';
		if (nota < this.state.media) return 'text-yellow-500';
		return 'text-green-500';
	}

	getStateColor(status: boolean): string | null {
		if (status) return `bg-green-100 text-green-900`;
		if (this.isAFSelected && this.state.af.precisa! > 7) return `bg-red-100 text-red-900`;
		if (this.state.nota! > 10) return `bg-yellow-100 text-yellow-900`;
		return null;
	}

	getState(status: boolean): string | null {
		if (status) return 'Aprovado'
		if (this.isAFSelected && this.state.af.precisa! > 7) return 'Reprovado'
		if (this.state.nota! > 10) return 'Prova Final';
		return null;
	}

	arredondarNota(n: number | null): number | null { return (n == null) ? null : Math.round((n + Number.EPSILON) * 10) / 10; }
	arredondarCampos<T extends object, K extends keyof T>(obj: T & Record<K, number | null>, chaves: readonly K[]): void {
		for (const key of chaves) {
			obj[key] = this.arredondarNota(obj[key]) as (T & Record<K, number | null>)[K];
		}
	}

	@ViewChild('resultadoSection') resultadoSection?: ElementRef;
	resultado(): IResultado {
		setTimeout(() => {
			this.resultadoSection?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}, 100);

		const s = this.state;
		this.arredondarCampos(s.af, ['precisa', 'max', 'min', 'mediaMin']);
    	this.arredondarCampos(s, ['nota', 'mediaN1', 'mediaN2', 'mediaFinal']);

		if (this.isAFSelected) {
			if (s.af.precisa! > 7) return { titulo: `Infelizmente você não tem direito a AF por ter uma média (${s.nota}) menor que 3` };

			return s.af.precisa
				? { titulo: `Você precisa de ${s.af.precisa} na AF!` }
				: { titulo: `Parabéns, você foi aprovado!` };
		}

		if (s.aprovado) return { titulo: `Parabéns, você não precisa de mais pontos por ter média suficiente!` };
		if (s.nota! <= 10) return { titulo: `Você precisa de ${s.nota} na ${this.provaLabel}` };

		const bonus = this.isQuartaProvaSelected ? s.calcularBonusParaAprovacao() : null;
		return {
			titulo: bonus ? 'Com as notas atuais, você vai para a AF.' : `Você já está de AF. Análises da ${this.provaLabel}:`,
			detalhe: [
				...(bonus ? [`Para passar direto, tire 10 na quarta prova e consiga com o professor um bônus de pelo menos ${bonus.pontos.toLocaleString('pt-BR')} na prova ${bonus.prova}.`] : []),
				bonus ? `Sem esse bônus, ao tirar 10, precisará de ${s.af.max} na AF.` : `Ao tirar 10, precisará de ${s.af.max} na AF.`,

				s.af.isMin
					? `Ao zerar, precisará de ${s.af.min} na AF.`
					: `Ao zerar, não terá direito a AF por ter uma média (${s.af.mediaMin}) menor que 3.`,

				s.af.precisa ? `Ao tirar ${s.af.precisa} terá direito a AF.` : '',
			]
		};
	}

	@ViewChild('formularioSection') formularioSection?: ElementRef;
	clear() {
		this.result = null;
		setTimeout(() => { this.formularioSection?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, 100);
	}

	calcularNota() {
		this.calculoAplicado = this.provaLabel;
		const s = this.state;
		s.regraNotas = this.notaForm.controls.regraNotas.value;
		s.media = this.notaForm.value.mediaEsperada?.media ?? 7;
		s.resetarEstado();

		const notaForm = this.notaForm.value;
		const ignorarQuartaNota = s.repeteMaiorNota && !this.isAFSelected;
		s.atribuirNotas([
			notaForm.primeiraNota ?? null,
			notaForm.segundaNota ?? null,
			notaForm.terceiraNota ?? null,
			ignorarQuartaNota ? 0 : notaForm.quartaNota ?? null,
		]);
		(s.atribuido) ? s.aplicarPontos(this.pointsArray.value) : console.error('Erro ao tentar aplicar pontos sem haver notas cadastradas');

		if (this.isAFSelected) {
			s.nota = s.mediaFinal ?? 0;

			if (s.nota < s.mediaMinimaAprovacao) {
				s.af.precisa = 10 - s.nota;
			} else {
				s.aprovado = true;
			}
			this.result = this.resultado();
			this.lastSnapshotStr = JSON.stringify(this.notaForm.getRawValue());
			return;
		}

		const precisaN2 = ((s.media * 5) - 2 * s.mediaN1) / 3;
		if (this.notaUnicaN2) {
			s.nota = s.calcularNotaProjetada('p3', s.mediaMinimaAprovacao) ?? 11;
		} else if (s.repeteMaiorNota) {
			s.nota = this.isQuartaProvaSelected
				? s.calcularNotaProjetada('p4', s.mediaMinimaAprovacao) ?? 11
				: precisaN2;
		} else {
			const mediaN2Arredondada = this.arredondarNota(precisaN2)!;
			s.nota = this.isQuartaProvaSelected
				? 2 * mediaN2Arredondada - s.notas.p3 - s.notas.p4
				: mediaN2Arredondada - s.mediaN2!;
		}

		if (s.nota < 0.05) {
			if (this.notaUnicaN2 || s.repeteMaiorNota || s.mediaFinal! >= s.mediaMinimaAprovacao) s.aprovado = true;
			this.result = this.resultado();
			this.lastSnapshotStr = JSON.stringify(this.notaForm.getRawValue());
			return;

		} else if (s.nota > 10) {
			s.calcularMediaSimulada(this.isQuartaProvaSelected);
			if (this.arredondarNota(s.af.mediaMax)! >= s.media) s.nota = 10;
		}

		s.mediaN2 = null;
		s.mediaFinal = null;
		this.result = this.resultado();
		this.lastSnapshotStr = JSON.stringify(this.notaForm.getRawValue());
	}

	getErroTratado(formControlName: string): string | null {
		const control = this.notaForm.get(formControlName);

		if (!control?.touched) return null;
		if (control.hasError('required')) return 'Esse campo é obrigatório';
		if (control.hasError('min')) return 'O valor não pode ser menor que 0';
		if (control.hasError('max')) return 'O valor não pode ser maior que 10';

		return null;
	}

	updateValidators(atualizarMedia = true) {
		const { segundaNota, terceiraNota: terceira, quartaNota: quarta, mediaEsperada: media } = this.notaForm.controls;
		const validadoresNota = [Validators.required, Validators.min(0), Validators.max(10)];
		if (this.notaUnicaN1) segundaNota.disable({ emitEvent: false });
		else segundaNota.enable({ emitEvent: false });

		if (!this.isQuartaProvaSelected && !this.isAFSelected) {
			terceira.clearValidators();
			terceira.reset();
			quarta.clearValidators();
			quarta.reset();
		} else {
			terceira.setValidators(validadoresNota);
			quarta.setValidators(this.isAFSelected && !this.notaUnicaN2 ? validadoresNota : null);
		}
		if (this.notaUnicaN2) quarta.disable({ emitEvent: false });
		else quarta.enable({ emitEvent: false });

		if (atualizarMedia) {
			if (!this.isAFSelected && this.isQuartaProvaSelected) quarta.reset();
			this.state.nota = null;
			media.setValue(this.isAFSelected ? null : this.medias[0], { emitEvent: false });
		}

		terceira.updateValueAndValidity();
		quarta.updateValueAndValidity();
		media.updateValueAndValidity();
	}
}
