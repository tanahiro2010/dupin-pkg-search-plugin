# Package Search

A Dupin extension for searching packages from npm, PyPI, RubyGems, crates.io, Go Modules, Maven Central, NuGet, and Packagist.

## Usage

Type `pkg-s <manager> <query>`:

```text
pkg-s npm react
pkg-s pip requests
pkg-s gem rails
pkg-s cargo serde
pkg-s go github.com/stretchr/testify
pkg-s maven guava
pkg-s nuget Newtonsoft.Json
pkg-s composer monolog
```

Choose a result to open its registry page. Use **Copy install command** to copy the command for the selected manager. The extension never installs packages.

Search results mark exact package-name matches. When the registry returns other candidates but no exact match, the extension says so and lists those candidates. PyPI and Go use ecosyste.ms exact-name lookups; when no exact package is available, the extension links to the registry search page.

## Data sources and attribution

Search results come from each registry's public API. PyPI and Go package metadata lookups use [ecosyste.ms Packages](https://packages.ecosyste.ms/). ecosyste.ms API data is licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); this extension attributes the source here.

Queries are sent to the selected registry service. The extension does not store search history or package data.

## Develop

Dupin loads the TypeScript entry module directly. It does not run a package manager when installing an extension, so the runtime source and `dupin.d.ts` are included in the repository.

```sh
npm ci
npm run check
npm test
dupin ext check .
dupin ext test .
```

Use `dupin ext dev .` to install a watched development copy while editing.

Pull requests and pushes to `main` run the type check and unit tests. Pushing a `v*` tag checks that it matches `package.json`, runs the same checks, packages the extension, and creates or updates the GitHub Release. The release workflow can also be run manually for an existing version tag.

Add a new backend by implementing the `PackageManager` interface under `src/managers/` and registering it in `src/managers/index.ts`.
