export const Switch = ({ checked, onCheckedChange }) => (
  <button 
    onClick={() => onCheckedChange(!checked)}
    className={`w-11 h-6 rounded-full transition-colors ${checked ? 'bg-[#5b2cff]' : 'bg-gray-600'}`}
  >
    <div className={`w-4 h-4 bg-white rounded-full transition-transform transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
  </button>
);