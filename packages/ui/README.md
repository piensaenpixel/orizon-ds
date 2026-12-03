# @opor/ui

Styled Angular components of the Opor library: standalone, signals, OnPush, Emulated styles that use only the
semantic tokens of `@opor/tokens`. Each component is its own entry point, with a test harness in `/testing`.

```ts
import { OporButton } from '@opor/ui/button';
import { OporButtonHarness } from '@opor/ui/button/testing';
```

Load `@opor/tokens/tokens.css` once in the app. See the repository's README and CONVENTIONS.md.
