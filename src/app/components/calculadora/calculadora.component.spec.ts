import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CalculadoraComponent } from './calculadora.component';
import { provideRouter } from '@angular/router';

describe('CalculadoraComponent', () => {
	let component: CalculadoraComponent;
	let fixture: ComponentFixture<CalculadoraComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [CalculadoraComponent],
			providers: [ provideRouter([]) ]
		}).compileComponents();

		fixture = TestBed.createComponent(CalculadoraComponent);
		component = fixture.componentInstance;
		component.result =  { titulo: 'Você foi aprovado!' };
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});

	it('should show results', () => {
		const sectionResult: HTMLElement = fixture.nativeElement.querySelector('[data-testid="section-result"]');
		expect(sectionResult).toBeTruthy();
	});

	it('should not show results', () => {
		component.result = null;
		fixture.detectChanges();
		const sectionResult: HTMLElement = fixture.nativeElement.querySelector('[data-testid="section-result"]');
		expect(sectionResult).not.toBeTruthy();
	});

	it('sinaliza alterações no formulário até recalcular ou voltar aos valores usados', () => {
		const simulacao = fixture.nativeElement.querySelector('[data-testid="section-result"]') as HTMLElement;
		const aviso = 'Alterações não aplicadas';
		component.notaForm.patchValue({ primeiraNota: 6, segundaNota: 8, terceiraNota: 7 });
		component.calcularNota();
		fixture.detectChanges();
		expect(simulacao.textContent).not.toContain(aviso);

		component.notaForm.controls.regraNotas.setValue('Repetir a maior nota');
		fixture.detectChanges();
		expect(simulacao.textContent).toContain(aviso);

		component.notaForm.controls.regraNotas.setValue('Média das duas notas');
		fixture.detectChanges();
		expect(simulacao.textContent).not.toContain(aviso);

		component.notaForm.controls.primeiraNota.setValue(7);
		fixture.detectChanges();
		expect(simulacao.textContent).toContain(aviso);
		component.calcularNota();
		fixture.detectChanges();
		expect(simulacao.textContent).not.toContain(aviso);
	});

	describe('getClassColor', () => {
		it.each([
			{ nota: -1, expected: 'text-neutral-500' },
			{ nota: 2,  expected: 'text-red-500' },
			{ nota: 5,  expected: 'text-yellow-500' },
			{ nota: 7,  expected: 'text-green-500' },

		])('should return "$expected" for value $nota', ({ nota, expected }) => {
			component.state.mediaN1 = nota;
			fixture.detectChanges();
			const h1: HTMLElement = fixture.nativeElement.querySelector('[data-testid="media-n1"]');

			expect(component.getClassColor(nota)).toBe(expected);
			expect(h1.classList).toContain(expected);
		});

		it('should define media 7 when isAFSelected', () => {
			jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(true);
			component.getClassColor(5);
			expect(component.state.media).toBe(7);
		});
	});

	it('should return correct getStateColor for different values', () => {
		expect(component.getStateColor(true)).toBe('bg-green-100 text-green-900');

		jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(true);
		component.state.af = { precisa: 8 } as any;
		expect(component.getStateColor(false)).toBe('bg-red-100 text-red-900');

		jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(false);
		component.state.nota = 20;
		expect(component.getStateColor(false)).toBe('bg-yellow-100 text-yellow-900');
	});

	it('should render correct getState for different values', () => {
		expect(component.getState(true)).toBe('Aprovado');

		jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(true);
		component.state.af = { precisa: 8 } as any;
		expect(component.getState(false)).toBe('Reprovado');

		jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(false);
		component.state.nota = 20;
		expect(component.getState(false)).toBe('Prova Final');
	});

	describe('resultado', () => {
		it('should render tooltip when mediaN2 is null', () => {
			jest.spyOn(component.state, 'aplicarPontos').mockImplementation(() => {
				component.state.notas = { p1: 0, p2: 0, p3: 0, p4: 0 } as any;
			});
			component.calcularNota();

			const tooltip = fixture.nativeElement.querySelector('[data-testid="tooltipMedia"]');
			expect(tooltip).toBeTruthy();
		});

		it('should not render tooltip when has mediaN2', () => {
			component.notaForm.patchValue({
				primeiraNota: 10,
				segundaNota: 10,
				terceiraNota: 10,
				quartaNota: 0,
			});
			jest.spyOn(component, 'isQuartaProvaSelected', 'get').mockReturnValue(false);
			component.calcularNota();

			let mediaN2 = component.state.mediaN2;
			expect(mediaN2).toBe(5);

			fixture.detectChanges();
			const tooltip = fixture.nativeElement.querySelector('[data-testid="tooltipMedia"]');
			expect(tooltip).not.toBeTruthy();
		});

		it.each([
			{ value: 8, nota: 2, response: `Infelizmente você não tem direito a AF por ter uma média` },
			{ value: 5, nota: null, response: `Você precisa de` },
			{ value: null, nota: null, response: `Parabéns, você foi aprovado!` },

		])('should return "$response" for value $value when has isAFSelected', ({ value, nota, response }) => {
			jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(true);
			component.state.af = { precisa: value } as any;
			component.state.nota = nota;
			expect(component.resultado().titulo).toContain(response);
		});

		it.each([
			{ value: 10, status: true, response: `Parabéns, você não precisa de mais pontos por ter média suficiente` },
			{ value: 8, status: false, response: `Você precisa de` },
			{ value: 12, status: false, response: `Você já está de AF.` },

		])('should return "$response" for value $value', ({ value, status, response }) => {
			jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(false);
			component.state.aprovado = status;
			component.state.nota = value;
			expect(component.resultado().titulo).toContain(response);
		});
	});

	describe('calcularNota', () => {
		let spyMediaSimulada: jest.SpyInstance;
		let spyIsAFSelected: jest.SpyInstance<boolean>;

		beforeEach(() => {
			component.notaForm.patchValue({ primeiraNota: 0, segundaNota: 0, terceiraNota: 0, quartaNota: 0 });
			spyIsAFSelected = jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(false);
			spyMediaSimulada = jest.spyOn(component.state, 'calcularMediaSimulada');
			component.notaForm.patchValue({ mediaEsperada: component.medias[0] });
		})

		describe('calcularMediaSimulada', () => {
			it('should require 10 on the fourth exam when the final average rounds up to 7', () => {
				component.notaForm.patchValue({ primeiraNota: 5, segundaNota: 5, terceiraNota: 6.5 });
				component.calcularNota();

				expect(component.result).toEqual({ titulo: 'Você precisa de 10 na Quarta prova' });
				expect(component.getState(component.state.aprovado)).toBeNull();
			});

			it.each([
				{ primeiraNota: 5, segundaNota: 5, terceiraNota: 6.49, bonus: '0,01 na prova 3' },
				{ primeiraNota: 5, segundaNota: 5, terceiraNota: 6, bonus: '0,5 na prova 3' },
				{ primeiraNota: 2, segundaNota: 2, terceiraNota: 9.8, bonus: '1,05 na prova 1' },
				{ primeiraNota: 3.7, segundaNota: 1, terceiraNota: 5, bonus: '7,55 na prova 2' },
				{ primeiraNota: 0, segundaNota: 0, terceiraNota: 0, bonus: null },
			])('should suggest the smallest feasible bonus for $primeiraNota, $segundaNota, $terceiraNota', ({ bonus, ...notas }) => {
				component.notaForm.patchValue(notas);
				component.calcularNota();
				const detalhes = component.result?.detalhe?.join(' ') ?? '';

				if (bonus) {
					expect(detalhes).toContain(`bônus de pelo menos ${bonus}`);
					expect(detalhes).toContain('Sem esse bônus, ao tirar 10');
				} else {
					expect(detalhes).not.toContain('bônus');
				}
			});

			it('should call calcularMediaSimulada when nota > 10', () => {
				jest.spyOn(component, 'isQuartaProvaSelected', 'get').mockReturnValue(true);

				component.notaForm.patchValue({ primeiraNota: 4, segundaNota: 4, terceiraNota: 5, quartaNota: 0 });
				component.calcularNota();
				expect(spyMediaSimulada).toHaveBeenCalled();
			});

			it('should use simple calculations when isQuartaProvaSelected is false', () => {
				jest.spyOn(component, 'isQuartaProvaSelected', 'get').mockReturnValue(false);

				component.notaForm.patchValue({ primeiraNota: 0, segundaNota: 0, terceiraNota: 0, quartaNota: 0 });
				component.calcularNota();
				const aux = component.state.mediaN1 * 2;

				expect(component.state.af.mediaMax).toBeCloseTo((aux + 30) / 5);
				expect(component.state.af.mediaMin).toBeCloseTo(aux / 5);
				expect(component.state.af.precisa).toBeCloseTo((15 - aux) / 3);
				expect(component.result?.detalhe?.join(' ')).not.toContain('bônus');
			});

			it('should include N2 bonus when simulating AF for N2', () => {
				jest.spyOn(component, 'isQuartaProvaSelected', 'get').mockReturnValue(false);
				component.pointsArray.setValue([false, false, false, true]);

				component.calcularNota();

				expect(component.state.af.mediaMin).toBe(0.6);
				expect(component.state.af.precisa).toBe(4);
			});

			it('should include N2 bonus when simulating AF for quarta prova', () => {
				jest.spyOn(component, 'isQuartaProvaSelected', 'get').mockReturnValue(true);
				component.pointsArray.setValue([false, false, false, true]);

				component.calcularNota();

				expect(component.state.af.mediaMin).toBe(0.6);
				expect(component.state.af.precisa).toBe(8);
			});

			it.each([
				{ nota: 7.4, mediaMin: 3, isMin: true, afMin: 7 },
				{ nota: 7.3, mediaMin: 2.9, isMin: false, afMin: null },
			])('should use rounded media when checking AF eligibility', ({ nota, mediaMin, isMin, afMin }) => {
				jest.spyOn(component, 'isQuartaProvaSelected', 'get').mockReturnValue(true);
				component.notaForm.patchValue({ primeiraNota: nota, segundaNota: nota, terceiraNota: 0, quartaNota: 0 });

				component.calcularNota();

				expect(component.state.af.mediaMin).toBe(mediaMin);
				expect(component.state.af.isMin).toBe(isMin);
				expect(component.state.af.min).toBe(afMin);
			});
		});

		it('should call aplicarPontos and resultado', () => {
			let spyAplicarPontos = jest.spyOn(component.state, 'aplicarPontos');
			let spyResultado = jest.spyOn(component, 'resultado');
			component.calcularNota();
			expect(spyAplicarPontos).toHaveBeenCalled();
			expect(spyResultado).toHaveBeenCalled();
		})

		it('should scroll to results', () => {
			jest.useFakeTimers();

			const scrollMock = jest.fn();
			component.calcularNota();
			component.resultadoSection = { nativeElement: { scrollIntoView: scrollMock } } as any;
			jest.advanceTimersByTime(100);
			expect(scrollMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });

			jest.useRealTimers();
		});

		it('should return correct values when isAFSelected', () => {
			spyIsAFSelected.mockReturnValue(true);

			component.calcularNota();
			expect(spyMediaSimulada).not.toHaveBeenCalled();

			component.notaForm.patchValue({ primeiraNota: 10, segundaNota: 10, terceiraNota: 10, quartaNota: 10 });
			component.calcularNota();
			expect(component.state.aprovado).toBeTruthy();
		});

		it('should return correct values when is approved', () => {
			component.notaForm.patchValue({ primeiraNota: 10, segundaNota: 10, terceiraNota: 10, quartaNota: 10 });

			component.calcularNota();
			expect(spyMediaSimulada).not.toHaveBeenCalled();
			expect(component.state.aprovado).toBeTruthy();
		});

		it('should keep N2 and quarta prova calculations consistent after rounding', () => {
			component.notaForm.patchValue({
				notaEsperada: component.choices[1],
				primeiraNota: 2.44,
				segundaNota: 2.44,
			});
			component.calcularNota();
			expect(component.result?.titulo).toContain('Você precisa de 10 na N2');

			component.notaForm.patchValue({ notaEsperada: component.choices[0], terceiraNota: 10 });
			component.calcularNota();
			expect(component.result?.titulo).toContain('Você precisa de 10 na Quarta prova');
		});

		it.each([
			{ terceiraNota: 9.95, response: 'Você precisa de 10 na Quarta prova' },
			{ terceiraNota: 9.90, response: 'Com as notas atuais, você vai para a AF.' },
		])('should respect final average rounding for quarta prova $terceiraNota', ({ terceiraNota, response }) => {
			component.notaForm.patchValue({ primeiraNota: 2.44, segundaNota: 2.44, terceiraNota, quartaNota: 0 });

			component.calcularNota();

			expect(component.result?.titulo).toContain(response);
		});

		it('should reapply the N2 menor nota bonus after simulating 10 in quarta prova', () => {
			component.notaForm.patchValue({ primeiraNota: 0, segundaNota: 0, terceiraNota: 2, quartaNota: 0 });
			component.pointsArray.setValue([false, true, false, false]);

			component.calcularNota();

			expect(component.state.af.mediaMax).toBe(3.9);
			expect(component.state.af.max).toBe(6.1);
			expect(component.result?.detalhe?.[0]).toContain('6.1');
		});
	});

	describe('Repetir a maior nota', () => {
		beforeEach(() => {
			component.notaForm.controls.regraNotas.setValue('Repetir a maior nota');
		});

		it('aplica bonificações antes de repetir a maior nota de cada etapa na AF', () => {
			component.notaForm.patchValue({ notaEsperada: component.choices[2] });
			component.notaForm.patchValue({ primeiraNota: 6, segundaNota: 8, terceiraNota: 4, quartaNota: 6 });
			component.pointsArray.setValue([true, false, false, true]);
			component.calcularNota();

			expect(component.state.notas).toEqual({ p1: 8, p2: 8, p3: 7, p4: 7 });
			expect(component.state.mediaFinal).toBe(7.4);
		});

		it('calcula a meta da N2 a partir da maior nota da primeira etapa', () => {
			component.notaForm.patchValue({ notaEsperada: component.choices[1], primeiraNota: 6, segundaNota: 8 });
			component.calcularNota();

			expect(component.state.mediaN1).toBe(8);
			expect(component.state.nota).toBe(6.3);
		});

		it.each([
			{ terceiraNota: 6.2, pontoNaMenor: false, precisa: 6.3 },
			{ terceiraNota: 7, pontoNaMenor: false, precisa: 0 },
			{ terceiraNota: 6, pontoNaMenor: true, precisa: 5.3 },
		])('calcula a quarta prova com terceira nota $terceiraNota e bônus $pontoNaMenor', ({ terceiraNota, pontoNaMenor, precisa }) => {
			component.notaForm.patchValue({ primeiraNota: 6, segundaNota: 8, terceiraNota });
			component.pointsArray.at(1).setValue(pontoNaMenor);
			component.calcularNota();

			expect(component.state.nota).toBe(precisa);
			expect(component.state.aprovado).toBe(precisa === 0);
		});

		it('simula a AF e o menor bônus com a regra ativa', () => {
			component.notaForm.patchValue({ primeiraNota: 0, segundaNota: 1, terceiraNota: 2 });
			component.calcularNota();

			expect(component.state.af.mediaMin).toBe(1.6);
			expect(component.state.af.mediaMax).toBe(6.4);
			expect(component.state.af.precisa).toBe(4.4);
			expect(component.result?.detalhe?.join(' ')).toContain('1,38 na prova 2');
		});
	});

	describe('Nota única', () => {
		it('troca Quarta prova por N2 e mantém a média escolhida', () => {
			const { regraNotas, notaEsperada, mediaEsperada } = component.notaForm.controls;
			mediaEsperada.setValue(component.medias[1]);
			regraNotas.setValue('Uma nota por etapa');
			fixture.detectChanges();

			const modos: HTMLElement = fixture.nativeElement.querySelector('[formcontrolname="notaEsperada"]');
			expect(modos.textContent).not.toContain('Quarta prova');
			expect(notaEsperada.value?.name).toBe('N2');
			expect(mediaEsperada.value).toBe(component.medias[1]);
			expect(fixture.nativeElement.querySelector('#segundaNota')).toBeNull();
			expect(fixture.nativeElement.querySelector('#terceiraNota')).toBeNull();
		});

		it.each([
			{ regra: 'Uma nota por etapa' as const, n1: 10 },
			{ regra: 'Uma nota só na N2' as const, n1: 7.5 },
		])('calcula a AF com $regra e aplica os bônus até o teto da nota', ({ regra, n1 }) => {
			component.notaForm.patchValue({ regraNotas: regra, notaEsperada: component.choices[2] });
			component.notaForm.patchValue({ primeiraNota: 9, segundaNota: 6, terceiraNota: 7, quartaNota: 0 });
			component.pointsArray.setValue([regra === 'Uma nota por etapa', true, regra === 'Uma nota por etapa', true]);
			fixture.detectChanges();
			component.calcularNota();

			expect(component.notaForm.valid).toBe(true);
			expect(fixture.nativeElement.querySelector('#quartaNota')).toBeNull();
			expect(fixture.nativeElement.querySelector('form').textContent).toContain('Um ponto na nota da N2');
			expect(component.state.mediaN1).toBe(n1);
			expect(component.state.mediaN2).toBe(9);
		});

		it('prevê a nota da N2 com os dois bônus', () => {
			component.notaForm.patchValue({ regraNotas: 'Uma nota por etapa', primeiraNota: 8 });
			component.pointsArray.setValue([false, true, false, true]);
			component.calcularNota();

			expect(component.result?.titulo).toBe('Você precisa de 4.3 na N2');
		});

		it('simula a AF quando os bônus na N2 ainda não permitem passar direto', () => {
			component.notaForm.patchValue({ regraNotas: 'Uma nota por etapa', primeiraNota: 1 });
			component.pointsArray.setValue([false, true, false, true]);
			component.calcularNota();

			expect(component.state.af.mediaMin).toBe(1.6);
			expect(component.state.af.mediaMax).toBe(6.4);
			expect(component.state.af.precisa).toBe(2.4);
		});
	});

	describe('aplicarPontos', () => {
		it('should have points', () => {
			component.state.aplicarPontos(component.pointsArray.value);
			expect(component.pointsArray).toBeDefined();
		})

		it('should add point to the smaller grade when b1 > b2', () => {
			jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(false);
			component.pointsArray.setValue([true, true, true, true]);
			component.state.atribuirNotas([5, 3, 0, 0]);
			component.state.aplicarPontos(component.pointsArray.value);
			let p1 = component.state.notas.p1;
			let p2 = component.state.notas.p2;
			let p3 = component.state.notas.p3;
			let p4 = component.state.notas.p4;
			expect(p1).toBe(6);
			expect(p2).toBe(5);
			expect(p3).toBe(2);
			expect(p4).toBe(1);
		});

		it('should add point to the smaller grade when b3 = b4', () => {
			jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(true);
			component.pointsArray.setValue([true, true, true, true]);
			component.state.atribuirNotas([5, 3, 0, 0]);
			component.state.aplicarPontos(component.pointsArray.value);
			let p3 = component.state.notas.p3;
			let p4 = component.state.notas.p4;
			expect(p3).toBe(2);
			expect(p4).toBe(1);
			let mediaN2 = component.state.mediaN2;
			expect(mediaN2).toBe(1.5);
		});
	});

	describe('formulário', () => {
		// Testar inicialização/envio do formulário e envio de valores corretos e incorretos

		describe('pointsArray', () => {
			it('should have points form array', () => {
				expect(component.pointsArray).toBeDefined();
				expect(component.pointsArray.length).toBe(component.points.length);
			});

			it('should reflect changes in points array', () => {
				component.pointsArray.at(0).setValue(true);
				expect(component.pointsArray.at(0).value).toBe(true);
			});
		});

		describe('getErroTratado', () => {
			it('should return null if control is not touched', () => {
				const result = component.getErroTratado('primeiraNota');
				expect(result).toBeNull();
			});

			it.each([
				{ value: null, response: 'Esse campo é obrigatório' },
				{ value: 8, response: null },
				{ value: -1, response: 'O valor não pode ser menor que 0' },
				{ value: 11, response: 'O valor não pode ser maior que 10' },

			])('should return "$response" for value $value', ({ value, response }) => {
				const control = component.notaForm.controls.primeiraNota;
				control.markAsTouched();
				control.setValue(value);
				expect(component.getErroTratado('primeiraNota')).toBe(response);
			});
		});

		describe('updateValidators', () => {
			it('should clear terceira and quarta validators when no AF and no quarta prova', () => {
				jest.spyOn(component, 'isQuartaProvaSelected', 'get').mockReturnValue(false);
				jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(false);

				component.notaForm.patchValue({
					terceiraNota: 5,
					quartaNota: 5,
				});

				component.updateValidators();
				const { terceiraNota, quartaNota, mediaEsperada } = component.notaForm.controls;

				expect(terceiraNota.validator).toBeNull();
				expect(quartaNota.validator).toBeNull();

				expect(terceiraNota.value).toBeNull();
				expect(quartaNota.value).toBeNull();

				expect(mediaEsperada.value).toEqual(component.medias[0]);
				expect(component.state.nota).toBeNull();
			});

			it('should require terceira and quarta when AF is selected', () => {
				jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(true);
				jest.spyOn(component, 'isQuartaProvaSelected', 'get').mockReturnValue(true);

				component.updateValidators();
				const { terceiraNota, quartaNota, mediaEsperada } = component.notaForm.controls;

				terceiraNota.setValue(null);
				quartaNota.setValue(null);

				expect(terceiraNota.hasError('required')).toBe(true);
				expect(quartaNota.hasError('required')).toBe(true);

				expect(mediaEsperada.value).toBeNull();
			});

			it('should require terceira but not quarta when quarta prova selected without AF', () => {
				jest.spyOn(component, 'isQuartaProvaSelected', 'get').mockReturnValue(true);
				jest.spyOn(component, 'isAFSelected', 'get').mockReturnValue(false);

				component.updateValidators();
				const { terceiraNota, quartaNota, mediaEsperada } = component.notaForm.controls;

				terceiraNota.setValue(null);
				quartaNota.setValue(null);

				expect(terceiraNota.hasError('required')).toBe(true);
				expect(quartaNota.hasError('required')).toBe(false);

				expect(mediaEsperada.value).toEqual(component.medias[0]);
			});

			it('should clear quarta when switching from AF to quarta prova', () => {
				component.notaForm.patchValue({
					notaEsperada: component.choices[2],
					quartaNota: 10,
				});
				component.notaForm.patchValue({ notaEsperada: component.choices[0] });

				expect(component.notaForm.controls.quartaNota.value).toBeNull();
			});
		});

		it('clear() should null result and scroll to form', () => {
			jest.useFakeTimers();

			const scrollMock = jest.fn();
			component.result = { titulo: 'teste' } as any;
			component.formularioSection = { nativeElement: { scrollIntoView: scrollMock } } as any;

			component.clear();
			expect(component.result).toBeNull();
			jest.advanceTimersByTime(100);
			expect(scrollMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });

			jest.useRealTimers();
		});
	});
});
