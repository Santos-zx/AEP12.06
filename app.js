// ─────────────────────────────────────────────────────────────────────────────
// CLASSE BASE: EmissionFactor
// Representa qualquer fonte de emissão de CO₂.
// Cada subclasse implementa sua própria lógica de cálculo.
// ─────────────────────────────────────────────────────────────────────────────
class EmissionFactor {
  /**
   * @param {string}   name      - Nome da categoria (ex: "Transporte")
   * @param {string}   icon      - Classe do ícone Tabler (ex: "ti-car")
   * @param {Function} calculate - Função (inputs) => number com a lógica de cálculo
   */
  constructor(name, icon, calculate) {
    this.name     = name;
    this.icon     = icon;
    this.calculate = calculate;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// SUBCLASSES: um fator de emissão para cada categoria
// ─────────────────────────────────────────────────────────────────────────────

class TransportFactor extends EmissionFactor {
  constructor() {
    super('Transporte', 'ti-car', (inputs) => {
      const rates = { carro: 0.21, moto: 0.14, publico: 0.07, bike: 0 };
      const km    = parseFloat(inputs.km) || 0;
      return km * (rates[inputs.transporte] || 0);
    });
  }
}

class EnergyFactor extends EmissionFactor {
  constructor() {
    super('Energia', 'ti-bolt', (inputs) => {
      const vals = { baixo: 45, medio: 95, alto: 190 };
      return vals[inputs.energia] || 95;
    });
  }
}

class FoodFactor extends EmissionFactor {
  constructor() {
    super('Alimentação', 'ti-meat', (inputs) => {
      const vals = { carne: 110, moderado: 55, vegetariano: 22 };
      return vals[inputs.alimentacao] || 55;
    });
  }
}

class ConsumptionFactor extends EmissionFactor {
  constructor() {
    super('Consumo', 'ti-shopping-cart', (inputs) => {
      const vals = { alto: 60, medio: 30, baixo: 10 };
      return vals[inputs.consumo] || 30;
    });
  }
}

class WasteFactor extends EmissionFactor {
  constructor() {
    super('Resíduos', 'ti-trash', (inputs) => {
      const vals = { alto: 40, medio: 20, baixo: 8 };
      return vals[inputs.residuos] || 20;
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ClassificationLevel
// Representa um nível de classificação da pegada de carbono.
// ─────────────────────────────────────────────────────────────────────────────
class ClassificationLevel {
  /**
   * @param {string} label    - Rótulo exibido (ex: "Baixa")
   * @param {string} icon     - Classe do ícone Tabler
   * @param {string} cssClass - Classe CSS que define as cores do painel
   * @param {number} maxValue - Valor máximo de CO₂ para este nível
   * @param {string} tip      - Dica personalizada exibida ao usuário
   */
  constructor(label, icon, cssClass, maxValue, tip) {
    this.label    = label;
    this.icon     = icon;
    this.cssClass = cssClass;
    this.maxValue = maxValue;
    this.tip      = tip;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CarbonClassifier
// Responsabilidade única: classificar um total de emissões em um nível.
// ─────────────────────────────────────────────────────────────────────────────
class CarbonClassifier {
  constructor() {
    this.levels = [
      new ClassificationLevel(
        'Baixa', 'ti-leaf', 'nivel-baixa', 150,
        'Excelente! Seu estilo de vida já é de baixo impacto. Considere energia solar e produtos locais para ir ainda mais longe.'
      ),
      new ClassificationLevel(
        'Média', 'ti-alert-triangle', 'nivel-media', 300,
        'Há espaço para melhorar. Priorize transporte coletivo ou bike e reduza o consumo de carne algumas vezes por semana.'
      ),
      new ClassificationLevel(
        'Alta', 'ti-flame', 'nivel-alta', Infinity,
        'Sua pegada está elevada. Migrar para transporte público, reduzir voos e adotar uma dieta mais vegetal pode reduzir em até 60% suas emissões.'
      ),
    ];
  }

  /**
   * Retorna o nível correspondente ao total informado.
   * @param {number} total
   * @returns {ClassificationLevel}
   */
  classify(total) {
    return this.levels.find(level => total <= level.maxValue);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CarbonCalculator
// Orquestra os fatores de emissão e delega a classificação.
// ─────────────────────────────────────────────────────────────────────────────
class CarbonCalculator {
  constructor() {
    this.factors = [
      new TransportFactor(),
      new EnergyFactor(),
      new FoodFactor(),
      new ConsumptionFactor(),
      new WasteFactor(),
    ];
    this.classifier = new CarbonClassifier();
  }

  /**
   * Computa o total de emissões e retorna o breakdown por categoria.
   * @param {Object} inputs - Valores lidos do formulário
   * @returns {{ total: number, breakdown: Array, level: ClassificationLevel }}
   */
  compute(inputs) {
    const breakdown = this.factors.map(factor => ({
      name:  factor.name,
      icon:  factor.icon,
      value: factor.calculate(inputs),
    }));

    const total = breakdown.reduce((sum, item) => sum + item.value, 0);
    const level = this.classifier.classify(total);

    return { total, breakdown, level };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// HistoryManager
// Armazena os últimos N cálculos realizados pelo usuário.
// ─────────────────────────────────────────────────────────────────────────────
class HistoryManager {
  /**
   * @param {number} maxItems - Limite de registros no histórico
   */
  constructor(maxItems = 5) {
    this.records  = [];
    this.maxItems = maxItems;
  }

  /** Adiciona um registro no início da lista e descarta o mais antigo se necessário. */
  push(entry) {
    this.records.unshift(entry);
    if (this.records.length > this.maxItems) {
      this.records.pop();
    }
  }

  getAll() {
    return this.records;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CarbonApp
// Controlador principal: lê o formulário, aciona o cálculo e atualiza o DOM.
// ─────────────────────────────────────────────────────────────────────────────
class CarbonApp {
  constructor() {
    this.calculator = new CarbonCalculator();
    this.history    = new HistoryManager();
  }

  /** Lê todos os valores do formulário e retorna um objeto de inputs. */
  _readInputs() {
    return {
      km:          document.getElementById('km').value,
      transporte:  document.getElementById('transporte').value,
      energia:     document.getElementById('energia').value,
      alimentacao: document.getElementById('alimentacao').value,
      consumo:     document.getElementById('consumo').value,
      residuos:    document.getElementById('residuos').value,
    };
  }

  /** Ponto de entrada chamado pelo botão do HTML. */
  calcular() {
    const inputs = this._readInputs();
    const result = this.calculator.compute(inputs);

    this._renderResult(result);

    this.history.push({
      label: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      total: result.total,
      level: result.level,
    });

    this._renderHistory();
  }

  /** Atualiza o painel de resultado no DOM. */
  _renderResult({ total, breakdown, level }) {
    const panel = document.getElementById('resultPanel');
    panel.className = `result-panel visible ${level.cssClass}`;

    document.getElementById('totalDisplay').textContent =
      total.toFixed(1) + ' kg CO₂';

    document.getElementById('badgeDisplay').innerHTML =
      `<i class="ti ${level.icon}" style="font-size:13px;"></i> ${level.label}`;

    const maxVal = Math.max(...breakdown.map(b => b.value), 1);

    document.getElementById('breakdownDisplay').innerHTML = breakdown
      .map(b => `
        <div class="breakdown-row">
          <div class="label-wrap">
            <i class="ti ${b.icon}" style="font-size:15px;"></i>
            ${b.name}
          </div>
          <div class="val">${b.value.toFixed(1)} kg</div>
        </div>
        <div class="bar-wrap">
          <div class="bar-fill" style="width:${Math.round(b.value / maxVal * 100)}%"></div>
        </div>
      `)
      .join('');

    const tip = document.getElementById('tipBox');
    tip.className = 'tip-box visible';
    tip.innerHTML = `<strong>Dica:</strong> ${level.tip}`;
  }

  /** Atualiza o histórico de cálculos no DOM. */
  _renderHistory() {
    const records = this.history.getAll();
    const section = document.getElementById('historySection');

    if (records.length < 2) {
      section.className = 'history-section';
      return;
    }

    section.className = 'history-section visible';
    document.getElementById('historyList').innerHTML = records
      .map(r => `
        <div class="history-item">
          <span class="h-label">${r.label}</span>
          <span class="h-val">${r.total.toFixed(1)} kg — ${r.level.label}</span>
        </div>
      `)
      .join('');
  }
}

// ─── Inicialização ────────────────────────────────────────────────────────────
const app = new CarbonApp();
