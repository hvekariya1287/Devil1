export const Tabs = ({ children, ...props }) => <div {...props}>{children}</div>
export const TabsList = ({ children, className }) => <div className={className}>{children}</div>
export const TabsTrigger = ({ children, className }) => <button className={className}>{children}</button>
export const TabsContent = ({ children, className }) => <div className={className}>{children}</div>