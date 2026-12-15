// Mock do splash nativo (spec 082): o módulo real depende de código nativo e
// não roda no Jest. Os espiões permitem checar o encadeamento com as fontes.
export const preventAutoHideAsync = jest.fn(async () => true);
export const hideAsync = jest.fn(async () => true);
export const setOptions = jest.fn();
