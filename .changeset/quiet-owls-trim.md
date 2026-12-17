---
'react-select': patch
---

Fixed `Async` and `AsyncCreatable` ignoring the value returned from `onInputChange`, so the input can now be transformed or cleared from the handler like it can with the regular `Select`
