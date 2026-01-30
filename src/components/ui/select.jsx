export const Select = ({ children, value, onValueChange }) => <div className="relative">{children}</div>
export const SelectTrigger = ({ children, className }) => <div className={className}>{children}</div>
export const SelectValue = ({ placeholder }) => <span>{placeholder}</span>
export const SelectContent = ({ children, className }) => <div className={className}>{children}</div>
export const SelectItem = ({ children, value }) => <div className="p-2 hover:bg-gray-800 cursor-pointer">{children}</div>