export const formatId = (id: number) => `#${String(id).padStart(3, '0')}`
export const formatName = (name: string) => name.replace(/-/g, ' ')
