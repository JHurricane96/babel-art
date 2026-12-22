# The drawing machine

**Changing (2026-12-22): do not run `make.sh` by hand.** The owner prefers to share a login: a service account
key for a Google Cloud project that holds nothing else, saved as a network secret on the `babel-art`
environment (type "GCP access token", for `*.googleapis.com`). Claude then makes, starts, stops and deletes
the machine from the session, and the results stay private. The rest of this page is the earlier plan and
will be rewritten once the key works.

A computer with a graphics card in the owner's own Google Cloud project, for films and quick drafts. It
takes its work from this branch and puts what it draws in a bucket. No key or password is shared with
anyone, and nobody has to sign in on it.

## For the owner

1. **A project with billing.** Make a project at https://console.cloud.google.com/projectcreate and add
   billing to it. A free trial account cannot have graphics cards: upgrade it to a paid one first (Google
   says that what is left of the trial credit stays yours until it runs out, 90 days after signing up).
2. **Run the setup.** With the project chosen at the top of the page, click the Cloud Shell button (`>_`, top right) and paste:

   ```sh
   bash <(curl -fsSL https://raw.githubusercontent.com/JHurricane96/babel-art/claude/artwork-review-improvements-bkx0ia/tools/strata-lab/concept/cloud/make.sh)
   ```

   The first time it will probably stop and say how to ask Google for one graphics card. When the email
   with their yes comes, paste the same line again.
3. **Tell Claude the name it prints at the end** (`strata-render-…`).

After that there is one thing to do: turn the machine on when Claude asks. It turns itself off after half
an hour with nothing to do, and in any case after six hours. To be rid of everything, run the same line with `unmake.sh` in place of `make.sh`.

**What it costs:** about $0.71 an hour while it is on (g2-standard-4 with one NVIDIA L4, us-central1), so
about $4.30 if it ever ran the full six hours; about $3 a month for its 30 GB disk, on or off. The setup asks
Google to email the owner at half and all of 30 a month (in the account's own currency). That is a warning,
not a limit.

**What it can and cannot do:** its identity can write to its one bucket and nothing else in the project.
Anyone with a file's full address can open that file, and nobody can list them; files go after 30 days. It
runs what is pushed to this branch, so whoever can push here can use it.

## For Claude

- Ask for work by pushing `jobs/NAME.json` (its form is at the top of `runner.mjs`). A job is done once;
  change the file to have it done again. The newest code on the branch is what runs.
- Results: `https://storage.googleapis.com/BUCKET/NAME/log.txt` (every 20 s), then the files, then
  `done.json` with their names. `https://storage.googleapis.com/BUCKET/machine.log` is the machine's own
  setup. **The bucket's name stays out of this repo, which is public.**
- `VISTA_GL=vulkan` or `egl` in a job's `env` makes Chromium use the card. `jobs/01-probe.json` tries each and
  says with what it drew; if the name has SwiftShader in it, the card is not being used.
- Take finished jobs out of `jobs/`, so that a new machine does not do them all again.

**Tried so far:** `make.sh` and `unmake.sh` with the real `gcloud` against a stand-in for Google (all but the
spending alert); `runner.mjs` against a stand-in branch and bucket. `machine.sh`, and the card itself, have not run yet.
