type CSSResultGroup = import('lit').CSSResultGroup

declare module '*.css' {
  const styles: CSSResultGroup
  export default styles
}
