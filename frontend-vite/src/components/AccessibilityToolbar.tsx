type AccessibilityToolbarProps = {
  isHighContrast: boolean;
  onToggleContrast: () => void;
  onIncreaseFont: () => void;
  onDecreaseFont: () => void;
  onResetFont: () => void;
  canIncreaseFont: boolean;
  canDecreaseFont: boolean;
  isDefaultFont: boolean;
};

export function AccessibilityToolbar({
  isHighContrast,
  onToggleContrast,
  onIncreaseFont,
  onDecreaseFont,
  onResetFont,
  canIncreaseFont,
  canDecreaseFont,
  isDefaultFont,
}: AccessibilityToolbarProps) {
  return (
    <div className="assistive-toolbar" role="toolbar" aria-label="Ferramentas de acessibilidade">
      <div className="assistive-group" role="group" aria-label="Tamanho da fonte">
        <button
          className="assistive-button"
          type="button"
          onClick={onDecreaseFont}
          disabled={!canDecreaseFont}
          aria-label="A- Diminuir tamanho da fonte"
        >
          A-
        </button>
        <button
          className="assistive-button"
          type="button"
          onClick={onResetFont}
          disabled={isDefaultFont}
          aria-label="A Voltar para o tamanho padrao da fonte"
        >
          A
        </button>
        <button
          className="assistive-button"
          type="button"
          onClick={onIncreaseFont}
          disabled={!canIncreaseFont}
          aria-label="A+ Aumentar tamanho da fonte"
        >
          A+
        </button>
      </div>

      <button
        className="assistive-button assistive-button-accent"
        type="button"
        onClick={onToggleContrast}
        aria-pressed={isHighContrast}
        aria-label={isHighContrast ? "Contraste padrao Usar contraste padrao" : "Alto contraste Ativar alto contraste"}
        title={isHighContrast ? "Contraste padrao" : "Alto contraste"}
      >
        <span aria-hidden="true">◐</span>
      </button>
    </div>
  );
}
