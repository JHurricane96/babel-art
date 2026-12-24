# Films on GitHub's machines

The owner, 2026-12-24: "Yes, draw the seven films on GitHub's machines". The repository is public, so GitHub lends it up to 20 machines at once for nothing. A push that changes `job.json` on
`claude/strata-concept-art` starts `.github/workflows/concept-films.yml`: every film in 20 pieces, one machine a piece, in software, as that commit has the scenes. (Made after `film.yml` of the render machine's
session, which draws one film.)

1. Look at each scene once with Mesa (`at.mjs`) and with SwiftShader (`at.mjs --cold`): what a shader leaves undefined may come out otherwise.
2. Write the films into `job.json`, raise `try`, push.
3. `fetch.sh RUN where`: can this run's storage be reached? Each run lies in another of 140 stores, of which the environment allows 40. If not, raise `try` and push again: the new run stops the old one.
4. `fetch.sh RUN FILM OUT.mp4` as soon as a film has its 20 pieces. They are kept a day.

The pieces are locked (`films.pem`), as anyone can fetch what a public repository's machines make. The key is only in the container that made it: a new session makes a pair of its own.
