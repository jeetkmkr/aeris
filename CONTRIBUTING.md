# Working on AERIS

`main` is the default branch. Each developer works on one of five separate branches according to their assignment.

| Branch | Purpose | Documentation |
| --- | --- | --- |
| `main` | Default branch for reviewed, integrated work | [Project plan](docs/plan.md) |
| `web-dev` | Interactive room and dashboard | [Dashboard](frontend/README.md) |
| `data` | Weather collection and processing | [Weather pilot](data-preparation/README.md) |
| `ML` | Room simulation and forecasting | [Modelling](ml/README.md) |
| `qa-testing` | Integration checks and experiment review | [QA](qa/README.md) |
| `deployment` | Hosting, release preparation and deployment | [Deployment](deployment/README.md) |

Fetch the latest changes, switch to your assigned branch and check its name before committing. Push to that same branch. Use `qa-testing` for integration checks and open a pull request into `main` for reviewed changes. Work on hosting and release configuration belongs on `deployment`. No branch currently triggers an automatic deployment.

Keep raw archives, generated models, local configuration and credentials outside Git. Record units, assumptions and data provenance when proposing changes. The [project plan](docs/plan.md) defines the scope.
