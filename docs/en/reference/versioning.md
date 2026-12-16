# Versioning and compatibility

## One version number

Each release has one version number `X.Y.Z` (following SemVer), shared by:

- the npm package `@officesdk/officesdk-core-editor`;
- the runtime archives of every platform, `officesdk-core-runtime-<version>-<target>.tar.gz` (named `offline-kit-<version>-<target>.tar.gz` up to 0.2.5-rc.7);
- the `guide/` notes in the runtime package;
- the document engine (the kit), which currently ships inside the runtime package.

The page package and the runtime must use the **same version**. Pre-releases look like `X.Y.Z-rc.N`; they are under the `next` tag on npm and marked Pre-release on GitHub Releases. Stable releases are under the `latest` tag.

## Upgrade rules

| Part | When it goes up |
| --- | --- |
| MAJOR | The protocol version changes, the work-root index version goes up, the public API of the page package changes incompatibly, or an editor's content model is replaced |
| MINOR | A new editor or capability, optional fields or error codes added within the protocol, or a minor upgrade of an editor |
| PATCH | Fixes, or a patch upgrade of an editor |

During `0.x`, an incompatible change may be released as MINOR only; the change notes then describe what to do when upgrading.

## Current version

<!--@include: ../api/_release.md-->

For every public release with its date, downloads and release notes, see [Release history](./releases.md).

- **Protocol version**: the version of the command frames between the host and the runtime, i.e. `protocolVersion` in the ready frame. A host and a runtime with different protocols cannot be used together.
- **Work-root index version**: the format version the runtime uses to record open documents in the work root; "readable" lists the older formats it can still open.
- **Downgrade floor**: the oldest runtime version that can still open a work root written by this version.

## Check versions at run time

The page package has the release information built in:

```ts
import { getReleaseInfo } from "@officesdk/officesdk-core-editor";

const release = getReleaseInfo();   // a deeply frozen object
release.version;                     // "0.2.5"
release.compat.protocolVersion;      // "5"
```

The same content is in `dist/release.json` in the package (package export path `@officesdk/officesdk-core-editor/release.json`), and `npx offline-kit info` shows it too.

The runtime's ready frame carries an optional `kitVersion` (the "kit" in the field name means the runtime). We suggest the host compares the two after it receives ready:

- `kitVersion` missing (an older runtime): skip the check;
- the two differ in a development build: report an error;
- the two differ in a production build: log a warning.

The runtime executable can also report its version directly: `offline-kit-runtime --version`, or add `--json` for the full release information.

## Upgrade and roll back

- Upgrade the npm package and the runtime together, keeping their versions the same.
- An existing work root can be opened by a newer runtime; to go back to an older runtime, its version must not be below the downgrade floor.
- If you changed the conversion configuration, put your custom content into `production.json` in the work root before the first start after upgrading; the runtime does not carry the configuration over from the old install location.

What changed in each version is in the [Release notes of OfficeSDK](https://github.com/officesdk/OfficeSDK/releases); which version goes with which runtime and npm package is in the [version table on the repository home page](https://github.com/officesdk/OfficeSDK#版本).
