import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'

// Isolated into its own chunk purely for weight. The full Prism build carries
// roughly 200 language grammars - COBOL, ABAP, Fortran among them - which
// measured at 215 kB gzipped, about half the entire bundle, to colour code
// blocks that many conversations never contain.
//
// Kept as the full build rather than prism-light so every language the agents
// might emit still highlights; the cost is now paid on first use instead of on
// first page load.
const CODE_STYLE = {
  margin: 0,
  padding: "1rem",
  background: "transparent",
  fontSize: "0.8125rem",
  lineHeight: 1.7,
}

function CodeHighlighter({ language, children }) {
  return (
    <SyntaxHighlighter
      language={language}
      style={oneDark}
      wrapLongLines
      customStyle={CODE_STYLE}
      codeTagProps={{ style: { fontFamily: "var(--font-mono)" } }}
    >
      {children}
    </SyntaxHighlighter>
  )
}

export default CodeHighlighter
