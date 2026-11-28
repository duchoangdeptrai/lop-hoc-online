export const Alert = ({ type = 'info', children, onClose }) =>
  children ? (
    <div className={`alert ${type}`} role="alert">
      <div className="row between" style={{ flexWrap: 'nowrap' }}>
        <span>{children}</span>
        {onClose && (
          <button type="button" className="btn sm secondary" onClick={onClose}>×</button>
        )}
      </div>
    </div>
  ) : null;

export const Spinner = ({ text = 'Đang tải...' }) => <div className="spinner">{text}</div>;

export const ProgressBar = ({ value = 0 }) => (
  <div className="progress" aria-label={`Tiến độ ${value}%`}>
    <div style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
  </div>
);

export const Badge = ({ tone = '', children }) => <span className={`badge ${tone}`}>{children}</span>;
