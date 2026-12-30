declare module '*.wasm' {
  const wasmModule: WebAssembly.Module;
  export default wasmModule;
}

declare module 'swisseph-wasm/wasm/swisseph.wasm' {
  const wasmModule: WebAssembly.Module;
  export default wasmModule;
}
