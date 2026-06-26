import { IInputs, IOutputs } from "./generated/ManifestTypes";

export class WindowsCalculator implements ComponentFramework.StandardControl<IInputs, IOutputs> {

  // ── PCF Context & Notification ──────────────────────────────────────────
  private _container: HTMLDivElement;
  private _notifyOutputChanged: () => void;
  private _context: ComponentFramework.Context<IInputs>;

  // ── Calculator State ────────────────────────────────────────────────────
  private _currentDisplay: string = "0";
  private _expression: string = "";
  private _firstOperand: number | null = null;
  private _operator: string | null = null;
  private _waitingForSecond: boolean = false;
  private _justCalculated: boolean = false;
  private _memory: number = 0;
  private _resultValue: number = 0;

  // ── DOM References ───────────────────────────────────────────────────────
  private _displayEl: HTMLElement;
  private _expressionEl: HTMLElement;
  private _activeOpBtn: HTMLElement | null = null;

  // ────────────────────────────────────────────────────────────────────────
  // PCF Lifecycle
  // ────────────────────────────────────────────────────────────────────────

  public init(
    context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void,
    state: ComponentFramework.Dictionary,
    container: HTMLDivElement
  ): void {
    this._context = context;
    this._notifyOutputChanged = notifyOutputChanged;
    this._container = container;
    this._render();
  }

  public updateView(context: ComponentFramework.Context<IInputs>): void {
    this._context = context;
    // If value was changed externally, reflect it
    const externalVal = context.parameters.value.raw;
    if (externalVal !== null && externalVal !== undefined && !this._justCalculated) {
      this._currentDisplay = this._formatNumber(externalVal);
      this._resultValue = externalVal;
      this._updateDisplay();
    }
    this._justCalculated = false;
  }

  public getOutputs(): IOutputs {
    return {
      value: this._resultValue
    };
  }

  public destroy(): void {
    this._container.innerHTML = "";
  }

  // ────────────────────────────────────────────────────────────────────────
  // Render
  // ────────────────────────────────────────────────────────────────────────

  private _render(): void {
    this._container.innerHTML = "";
    this._container.style.cssText = "display:flex;justify-content:center;align-items:flex-start;padding:8px;box-sizing:border-box;min-width:322px;";

    const wrapper = document.createElement("div");
    wrapper.className = "calc-wrapper";

    wrapper.innerHTML = `
      <!-- ── Title bar ── -->
      <div class="calc-titlebar">
        <button class="calc-hamburger" aria-label="Menu">&#9776;</button>
        <span class="calc-titlebar-title">Calculator</span>
        <div class="calc-titlebar-controls">
          <button aria-label="Minimise">&#8211;</button>
          <button aria-label="Maximise">&#9633;</button>
          <button class="ctrl-close" aria-label="Close">&#10005;</button>
        </div>
      </div>

      <!-- ── Mode row ── -->
      <div class="calc-mode-row">
        <span class="calc-mode-title">Standard</span>
        <button class="calc-history-btn" aria-label="History">&#9203;</button>
      </div>

      <!-- ── Display ── -->
      <div class="calc-display">
        <div class="calc-expression" id="calc-expression"></div>
        <div class="calc-result" id="calc-result">0</div>
      </div>

      <!-- ── Memory row (6 columns) ── -->
      <div class="calc-mem-grid">
        <button class="calc-btn calc-btn-mem" data-action="mc">MC</button>
        <button class="calc-btn calc-btn-mem" data-action="mr">MR</button>
        <button class="calc-btn calc-btn-mem" data-action="mplus">M+</button>
        <button class="calc-btn calc-btn-mem" data-action="mminus">M&#8722;</button>
        <button class="calc-btn calc-btn-mem" data-action="ms">MS</button>
        <button class="calc-btn calc-btn-mem" data-action="mlist">M<sup style="font-size:8px;">&#9660;</sup></button>
      </div>

      <!-- ── Main button grid (4 columns) ── -->
      <div class="calc-main-grid">

        <!-- Row 1: %  CE  C  ⌫ -->
        <button class="calc-btn calc-btn-gray" data-action="percent">%</button>
        <button class="calc-btn calc-btn-gray" data-action="ce">CE</button>
        <button class="calc-btn calc-btn-gray" data-action="clear">C</button>
        <button class="calc-btn calc-btn-gray" data-action="backspace">&#9003;</button>

        <!-- Row 2: 1/x  x²  √x  ÷ -->
        <button class="calc-btn calc-btn-gray" data-action="reciprocal" style="font-size:13px;">&#185;&#8260;&#x2093;</button>
        <button class="calc-btn calc-btn-gray" data-action="square">x&#178;</button>
        <button class="calc-btn calc-btn-gray" data-action="sqrt">&#8730;x</button>
        <button class="calc-btn calc-btn-op"  data-action="divide">&#247;</button>

        <!-- Row 3: 7  8  9  × -->
        <button class="calc-btn calc-btn-dark" data-action="digit" data-digit="7">7</button>
        <button class="calc-btn calc-btn-dark" data-action="digit" data-digit="8">8</button>
        <button class="calc-btn calc-btn-dark" data-action="digit" data-digit="9">9</button>
        <button class="calc-btn calc-btn-op"  data-action="multiply">&#215;</button>

        <!-- Row 4: 4  5  6  − -->
        <button class="calc-btn calc-btn-dark" data-action="digit" data-digit="4">4</button>
        <button class="calc-btn calc-btn-dark" data-action="digit" data-digit="5">5</button>
        <button class="calc-btn calc-btn-dark" data-action="digit" data-digit="6">6</button>
        <button class="calc-btn calc-btn-op"  data-action="subtract">&#8722;</button>

        <!-- Row 5: 1  2  3  + -->
        <button class="calc-btn calc-btn-dark" data-action="digit" data-digit="1">1</button>
        <button class="calc-btn calc-btn-dark" data-action="digit" data-digit="2">2</button>
        <button class="calc-btn calc-btn-dark" data-action="digit" data-digit="3">3</button>
        <button class="calc-btn calc-btn-op"  data-action="add">+</button>

        <!-- Row 6: +/−  0 (x2)  .  = -->
        <button class="calc-btn calc-btn-dark" data-action="negate" style="font-size:17px;">&#177;</button>
        <button class="calc-btn calc-btn-dark calc-btn-zero" data-action="digit" data-digit="0">0</button>
        <button class="calc-btn calc-btn-dark" data-action="decimal">.</button>
        <button class="calc-btn calc-btn-eq"  data-action="equals">=</button>
      </div>
    `;

    this._container.appendChild(wrapper);

    // Cache display refs
    this._displayEl    = wrapper.querySelector("#calc-result")     as HTMLElement;
    this._expressionEl = wrapper.querySelector("#calc-expression") as HTMLElement;

    // Event delegation on the whole wrapper
    wrapper.addEventListener("click", (e: MouseEvent) => this._handleClick(e));

    // Keyboard support (attached to document so it always fires)
    document.addEventListener("keydown", (e: KeyboardEvent) => this._handleKeyboard(e));
  }

  // ────────────────────────────────────────────────────────────────────────
  // Event Handling
  // ────────────────────────────────────────────────────────────────────────

  private _handleClick(e: MouseEvent): void {
    const target = (e.target as HTMLElement).closest("[data-action]") as HTMLElement | null;
    if (!target) return;

    // Ripple
    this._addRipple(target, e);

    const action = target.dataset.action!;

    switch (action) {
      // Digits
      case "digit":
        this._inputDigit(target.dataset.digit!);
        break;
      case "decimal":
        this._inputDecimal();
        break;
      case "negate":
        this._negate();
        break;

      // Basic operators
      case "add":
        this._setOperator("+", target);
        break;
      case "subtract":
        this._setOperator("-", target);
        break;
      case "multiply":
        this._setOperator("*", target);
        break;
      case "divide":
        this._setOperator("/", target);
        break;

      // Actions
      case "equals":
        this._calculate();
        break;
      case "clear":
        this._clear();
        break;
      case "ce":
        this._clearEntry();
        break;
      case "backspace":
        this._backspace();
        break;
      case "percent":
        this._percent();
        break;
      case "reciprocal":
        this._reciprocal();
        break;
      case "square":
        this._square();
        break;
      case "sqrt":
        this._squareRoot();
        break;

      // Memory
      case "mc":
        this._memory = 0;
        break;
      case "mr":
        this._currentDisplay = this._formatNumber(this._memory);
        this._updateDisplay();
        break;
      case "mplus":
        this._memory += parseFloat(this._currentDisplay);
        break;
      case "mminus":
        this._memory -= parseFloat(this._currentDisplay);
        break;
      case "ms":
        this._memory = parseFloat(this._currentDisplay);
        break;
    }
  }

  private _handleKeyboard(e: KeyboardEvent): void {
    if (!this._container.isConnected) return;

    switch (e.key) {
      case "0": case "1": case "2": case "3": case "4":
      case "5": case "6": case "7": case "8": case "9":
        this._inputDigit(e.key);
        break;
      case ".": case ",":
        this._inputDecimal();
        break;
      case "+":
        this._setOperator("+", null);
        break;
      case "-":
        this._setOperator("-", null);
        break;
      case "*":
        this._setOperator("*", null);
        break;
      case "/":
        e.preventDefault();
        this._setOperator("/", null);
        break;
      case "Enter": case "=":
        this._calculate();
        break;
      case "Escape":
        this._clear();
        break;
      case "Backspace":
        this._backspace();
        break;
      case "%":
        this._percent();
        break;
      case "F9":
        this._negate();
        break;
    }
  }

  // ────────────────────────────────────────────────────────────────────────
  // Calculator Logic
  // ────────────────────────────────────────────────────────────────────────

  private _inputDigit(digit: string): void {
    if (this._waitingForSecond || this._justCalculated) {
      this._currentDisplay = digit;
      this._waitingForSecond = false;
      this._justCalculated = false;
    } else {
      if (this._currentDisplay === "0") {
        this._currentDisplay = digit;
      } else {
        if (this._currentDisplay.replace("-", "").length >= 15) return;
        this._currentDisplay += digit;
      }
    }
    this._updateDisplay();
  }

  private _inputDecimal(): void {
    if (this._waitingForSecond || this._justCalculated) {
      this._currentDisplay = "0.";
      this._waitingForSecond = false;
      this._justCalculated = false;
    } else if (!this._currentDisplay.includes(".")) {
      this._currentDisplay += ".";
    }
    this._updateDisplay();
  }

  private _negate(): void {
    const val = parseFloat(this._currentDisplay);
    if (val !== 0) {
      this._currentDisplay = this._formatNumber(-val);
      this._updateDisplay();
    }
  }

  private _setOperator(op: string, btn: HTMLElement | null): void {
    // If there's a pending calculation, compute first
    if (this._firstOperand !== null && !this._waitingForSecond && !this._justCalculated) {
      this._calculate(false);
    }

    this._firstOperand = parseFloat(this._currentDisplay);
    this._operator = op;
    this._waitingForSecond = true;
    this._justCalculated = false;

    // Update expression label
    const opSymbol = op === "+" ? "+" : op === "-" ? "−" : op === "*" ? "×" : "÷";
    this._expressionEl.textContent = `${this._formatNumber(this._firstOperand)} ${opSymbol}`;

    // Highlight active operator button
    this._clearActiveOp();
    if (btn && (btn.classList.contains("calc-btn-op") || btn.classList.contains("calc-btn-light"))) {
      btn.classList.add("active");
      this._activeOpBtn = btn;
    }
  }

  private _calculate(final: boolean = true): void {
    if (this._operator === null || this._firstOperand === null) {
      // No operation pending - just push current value as output
      this._resultValue = parseFloat(this._currentDisplay);
      this._justCalculated = true;
      this._notifyOutputChanged();
      return;
    }

    const second = parseFloat(this._currentDisplay);
    let result: number;
    const opSymbol = this._operator === "+" ? "+" : this._operator === "-" ? "−" : this._operator === "*" ? "×" : "÷";

    // Update expression display
    if (final) {
      this._expressionEl.textContent = `${this._formatNumber(this._firstOperand)} ${opSymbol} ${this._formatNumber(second)} =`;
    }

    switch (this._operator) {
      case "+":
        result = this._firstOperand + second;
        break;
      case "-":
        result = this._firstOperand - second;
        break;
      case "*":
        result = this._firstOperand * second;
        break;
      case "/":
        if (second === 0) {
          this._currentDisplay = "Cannot divide by zero";
          this._updateDisplay();
          this._operator = null;
          this._firstOperand = null;
          this._waitingForSecond = false;
          return;
        }
        result = this._firstOperand / second;
        break;
      default:
        result = second;
    }

    // Handle floating point precision
    result = parseFloat(result.toPrecision(15).replace(/\.?0+$/, ""));

    this._currentDisplay = this._formatNumber(result);
    this._resultValue = result;

    if (final) {
      this._operator = null;
      this._firstOperand = null;
      this._waitingForSecond = false;
      this._justCalculated = true;
      this._clearActiveOp();
    } else {
      this._firstOperand = result;
      this._waitingForSecond = true;
    }

    this._updateDisplay();
    this._notifyOutputChanged();
  }

  private _clear(): void {
    this._currentDisplay = "0";
    this._expression = "";
    this._firstOperand = null;
    this._operator = null;
    this._waitingForSecond = false;
    this._justCalculated = false;
    this._expressionEl.textContent = "";
    this._clearActiveOp();
    this._updateDisplay();
  }

  private _clearEntry(): void {
    this._currentDisplay = "0";
    this._waitingForSecond = false;
    this._updateDisplay();
  }

  private _backspace(): void {
    if (this._justCalculated || this._waitingForSecond) return;
    if (this._currentDisplay.length > 1 && this._currentDisplay !== "-0") {
      this._currentDisplay = this._currentDisplay.slice(0, -1);
      if (this._currentDisplay === "-") this._currentDisplay = "0";
    } else {
      this._currentDisplay = "0";
    }
    this._updateDisplay();
  }

  private _percent(): void {
    const val = parseFloat(this._currentDisplay);
    if (this._firstOperand !== null) {
      this._currentDisplay = this._formatNumber((this._firstOperand * val) / 100);
    } else {
      this._currentDisplay = this._formatNumber(val / 100);
    }
    this._updateDisplay();
  }

  private _reciprocal(): void {
    const val = parseFloat(this._currentDisplay);
    if (val === 0) {
      this._currentDisplay = "Cannot divide by zero";
      this._expressionEl.textContent = "1/(0)";
    } else {
      this._expressionEl.textContent = `1/(${this._formatNumber(val)})`;
      this._currentDisplay = this._formatNumber(1 / val);
    }
    this._waitingForSecond = false;
    this._justCalculated = true;
    this._resultValue = parseFloat(this._currentDisplay) || 0;
    this._updateDisplay();
    this._notifyOutputChanged();
  }

  private _square(): void {
    const val = parseFloat(this._currentDisplay);
    this._expressionEl.textContent = `sqr(${this._formatNumber(val)})`;
    const result = val * val;
    this._currentDisplay = this._formatNumber(result);
    this._resultValue = result;
    this._waitingForSecond = false;
    this._justCalculated = true;
    this._updateDisplay();
    this._notifyOutputChanged();
  }

  private _squareRoot(): void {
    const val = parseFloat(this._currentDisplay);
    if (val < 0) {
      this._currentDisplay = "Invalid input";
      this._expressionEl.textContent = `√(${this._formatNumber(val)})`;
    } else {
      this._expressionEl.textContent = `√(${this._formatNumber(val)})`;
      const result = Math.sqrt(val);
      this._currentDisplay = this._formatNumber(result);
      this._resultValue = result;
      this._notifyOutputChanged();
    }
    this._waitingForSecond = false;
    this._justCalculated = true;
    this._updateDisplay();
  }

  // ────────────────────────────────────────────────────────────────────────
  // Display Helpers
  // ────────────────────────────────────────────────────────────────────────

  private _updateDisplay(): void {
    if (!this._displayEl) return;

    this._displayEl.textContent = this._currentDisplay;

    // Responsive font sizing
    const len = this._currentDisplay.length;
    this._displayEl.classList.remove("small", "xsmall");
    if (len > 16) {
      this._displayEl.classList.add("xsmall");
    } else if (len > 10) {
      this._displayEl.classList.add("small");
    }
  }

  private _formatNumber(n: number): string {
    if (!isFinite(n)) return n > 0 ? "Infinity" : "-Infinity";
    // Format with up to 10 decimal places, strip trailing zeros
    const str = parseFloat(n.toPrecision(15)).toString();
    // Add thousands separators only for display if it's an integer
    if (!str.includes(".") && !str.includes("e") && Math.abs(n) >= 1000) {
      return parseInt(str).toLocaleString("en-US");
    }
    return str;
  }

  private _clearActiveOp(): void {
    if (this._activeOpBtn) {
      this._activeOpBtn.classList.remove("active");
      this._activeOpBtn = null;
    }
  }

  private _addRipple(el: HTMLElement, e: MouseEvent): void {
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const ripple = document.createElement("span");
    ripple.className = "calc-ripple";
    ripple.style.cssText = `left:${x}px;top:${y}px;`;
    el.appendChild(ripple);

    ripple.addEventListener("animationend", () => ripple.remove());
  }
}
