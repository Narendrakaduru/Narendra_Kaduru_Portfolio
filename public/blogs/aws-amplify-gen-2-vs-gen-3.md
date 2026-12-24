# AWS Amplify in 2026: Gen 2 vs Gen 3

If you search for "AWS Amplify" today, you will find three different products wearing the same name. That is not a documentation quirk. Amplify Gen 1 is in maintenance mode, Gen 2 is a TypeScript backend framework, and the new AWS Amplify (Gen 3) is a managed hosting, database, and sign-in service driven by the AWS CLI.

Most of the confusion I see in AWS teams is not about Amplify's features. It is about starting from a tutorial written for the wrong generation. You copy a command, it fails, and you spend an afternoon untangling Cognito, IAM, and build settings that belong to a different product.

This post is a practical map of the three generations, with the commands from the official AWS docs, the operational trade-offs, and a simple rule for choosing. No benchmarks, no magic numbers, just what each generation actually does.

## The three generations, without the marketing

| | Gen 1 | Gen 2 | New AWS Amplify (Gen 3) |
| --- | --- | --- | --- |
| Status | Maintenance mode; end of life **May 1, 2027** | Active | Recommended by AWS for new web apps |
| Entry point | `amplify` CLI | `npm create amplify@latest` | `aws amplifygen3` (AWS CLI v2) |
| Backend definition | CLI prompts and generated CloudFormation | TypeScript (`defineAuth`, `defineData`, `defineStorage`) on CDK L3 constructs | Framework detection plus `amplify.jsonc`; SQL migrations |
| Data layer | AppSync / DynamoDB by default | AppSync / DynamoDB by default | Managed PostgreSQL with a PostgREST-compatible Data API |
| Auth | Amazon Cognito | Amazon Cognito | Managed sign-in on Better Auth |
| Local loop | `amplify push` | `npx ampx sandbox` + `amplify_outputs.json` | `aws amplifygen3 local run` |
| Who owns the infrastructure | You and the Amplify CLI | You, in TypeScript/CDK | Amplify, from your code and config |

The single most important line in that table is the first one. AWS states on the [Amplify Gen 2 docs home page](https://docs.amplify.aws/react/start/) that Gen 1 entered maintenance mode and reaches end of life on May 1, 2027. If you are starting a new app, Gen 1 is out. If you have an existing Gen 1 app, migration is a real task on the roadmap, not something to discover in 2027.

## Deploy a site with the Gen 3 CLI

The [Gen 3 website tutorial](https://docs.aws.amazon.com/amplify/latest/userguide/getting-started.html) is deliberately short. You need the latest AWS CLI v2 with the `aws amplifygen3` subcommand, AWS credentials (`aws login` or `aws sso login`, checked with `aws sts get-caller-identity`), and Node.js 24 or later.

```bash
npx create-next-app@latest my-app
cd my-app
aws amplifygen3 local init
```

`local init` only writes files on your machine. It detects the framework—Next.js, Nuxt, Astro, SvelteKit, React with Vite, and others—and creates `amplify.jsonc` with the build settings. Amplify does not create anything in your AWS account until you deploy.

```bash
aws amplifygen3 deploy
aws amplifygen3 deploy --env production
```

The first command creates the app in your account and returns a preview URL. The second promotes to `production`. There is no CloudFormation template, no CDK app, and no IAM JSON to hand-write. The [Gen 3 welcome guide](https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html) calls this framework-defined infrastructure: Amplify reads your project and generates the build setup to match.

Two details matter for anyone used to CI/CD pipelines. First, deploying from Git and deploying from your terminal are different flows: when your `amplify.jsonc` has a `backend` section (enabled with `local init --type fullstack` or `local backend add`), the first `aws amplifygen3 deploy` from the CLI creates the backend; a deployment triggered by a Git push does not. Second, every app gets `preview` and `production` environments with separate URLs, integrations, and secrets. When you finish experimenting, `aws amplifygen3 app delete --app my-app --yes` deletes the app and both environments. It is permanent, so do not run it on a real project by habit. Note that `app delete` does **not** delete integrations: remove each one with `aws amplifygen3 integration delete --name <integration-name>`.

### Adding a backend the Gen 3 way

For a full-stack app, the [full-stack tutorial](https://docs.aws.amazon.com/amplify/latest/userguide/getting-started-tutorial-fullstack.html) adds a backend with one flag and then uses SQL migrations for schema changes:

```bash
aws amplifygen3 local init --type fullstack
aws amplifygen3 local migration create --description "create notes"
```

A migration is plain SQL. Here is the shape of the table and row-level security (RLS) policy from the tutorial:

```sql
create table public.notes (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid(),
  body       text not null,
  created_at timestamptz not null default now()
);

alter table public.notes enable row level security;
create policy "own_select" on public.notes for select to authenticated
  using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.notes to authenticated;
```

That is a genuine shift from Gen 2. You define access in the database with RLS, while the Data API exposes tables over HTTPS. Each environment keeps its backend data in its own branches, so `preview` users and notes never mix with `production`.

## Why Gen 3 is different for DevOps teams

Two things in Gen 3 matter more to a DevOps reader than the launch speed.

**It is agent-ready by design.** AWS ships an [agent skill for Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html) that you install with `aws agent-toolkit add-skill --skill-name aws-amplify`. It teaches coding agents the `aws amplifygen3` commands, supports `--output json` for scripts, and stops before risky actions: production deploys, deleting an app, environment, integration, or domain, disabling access control, and deleting backend data. The configuration is commit-friendly too—`amplify.jsonc` and `migrations/` go in Git, while `.secrets/` and `amplify.local.json` stay out. That is a much safer contract for agent-driven infrastructure than a chat window with broad AWS keys.

**It uses flat monthly plans.** The [pricing and spend limits guide](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.md) describes Basic, Pro, and Pro Plus plans with one monthly price covering hosting on a global CDN, server-side compute and builds, the Postgres backend with sign-in and the Data API, and the managed firewall. Overage is off by default; on paid plans you can enable it with a cap. Connected resources such as Amazon S3, Amazon Bedrock, Route 53, and CloudWatch Logs are billed separately. For teams that got burned by itemised build minutes, data transfer, and per-request billing on older hosting setups, a predictable monthly allowance is a real operational change—just watch the allowance limits, because exceeding compute or backend allowances pauses the backend rather than quietly scaling the bill.

## When Gen 2 is still the right call

Gen 2 is not dead. If your team wants backend resources expressed as TypeScript and you need a CDK escape hatch, the [Gen 2 manual installation guide](https://docs.amplify.aws/react/start/manual-installation/) still describes a clean code-first workflow:

```bash
npm create amplify@latest
npx ampx sandbox
```

The backend lives in a predictable folder structure:

```text
amplify/
├── auth/resource.ts
├── data/resource.ts
├── backend.ts
└── package.json
```

A resource definition is ordinary TypeScript, and authorization rules live next to the model:

```ts
// amplify/data/resource.ts
import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  Todo: a.model({
    content: a.string(),
  }).authorization(allow => [allow.owner()]),
});

export type Schema = ClientSchema<typeof schema>;
export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
```

`amplify/backend.ts` wires the resources together, and `defineBackend` compiles them into CloudFormation through CDK L3 constructs. That means you can add a custom CDK stack—an Amazon Location map, a queue, a VPC-attached service—in the same deployment. The [Gen 2 concepts guide](https://docs.amplify.aws/react/how-amplify-works/concepts/) explains that `@aws-amplify/backend` wraps CDK constructs, so extending generated resources does not require a parallel infrastructure repo.

Local development runs against `npx ampx sandbox`, the "localhost-equivalent for your app backend," which writes `amplify_outputs.json`. The frontend passes that file to `Amplify.configure(outputs)`. In Git-based environments, shared branches map 1:1 to Git branches, with pull request previews before merging. That model is familiar if you already treat [CI/CD as an engineering contract](/blog/jenkins-vs-gitlab-ci/).

**The question every DevOps reader asks next: can you migrate Gen 2 to Gen 3?** AWS documents [Gen 1 → Gen 2 migration](https://docs.amplify.aws/react/start/migrate-to-gen2/), and the Gen 3 user guide documents [moving a web app from Amplify Hosting](https://docs.aws.amazon.com/amplify/latest/userguide/migrate-from-amplify-hosting.html) (frontend hosting only). What AWS does **not** document is an in-place Gen 2 backend → Gen 3 backend migration: there is no switch that turns AppSync, DynamoDB, and Cognito resources into Gen 3's managed Postgres, Better Auth, and Data API. The closest documented bridge is [hosting a Gen 3 app against an existing Gen 2 backend](https://docs.aws.amazon.com/amplify/latest/userguide/build-with-amplifygen3-amplify-gen2-backend.html): run `ampx pipeline-deploy` first, then `ampx generate outputs`, then `aws amplifygen3 deploy` in one ordered CI job, because parallel triggers can read stale outputs. That keeps your Gen 2 data model but moves the frontend onto Gen 3's flat plan, at the cost of a CI role with `AmplifyBackendDeployFullAccess` and tighter coupling between app deploys and backend deploys. If you want Gen 3's Postgres backend, budget a real data and auth migration, not a CLI flip.

## The operational gotchas nobody puts in the demo

1. **The commands are not interchangeable.** `npm create amplify`, `npx ampx sandbox`, and `amplify_outputs.json` belong to Gen 2. `aws amplifygen3`, `amplify.jsonc`, and SQL migrations belong to Gen 3. Mixing them is the fastest way to break a build.
2. **A backend is a real environment, not a mock.** Gen 3 preview and production environments have separate backend branches—separate databases and separate users. Your local test users will not exist in preview, and preview users will not exist in production. That is a feature, but it surprises people during demos.
3. **Keep private keys out of browser code.** The full-stack tutorial is explicit that `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` are safe in the browser, while a key that bypasses RLS is not. If you need server-only access to Secrets Manager or private S3 from Next.js SSR, use Amplify Hosting's IAM compute roles as shown in this [AWS blog walkthrough](https://aws.amazon.com/blogs/mobile/iam-compute-roles-for-server-side-rendering-with-aws-amplify-hosting/).
4. **Authorization has to be tested at the API boundary.** Hiding a button is not access control. Test that user A cannot read or update user B's rows, whether you wrote `allow.owner()` in Gen 2 or an RLS policy in Gen 3. This is the same discipline that makes [scoped tools safer than unrestricted shells](/blog/dumb-vs-agentic-pipelines/).
5. **Clean up what you create.** Amplify resources can incur charges while they exist. `app delete` removes the app, environments, backend, backups, and users, but leaves integrations behind—delete those separately with `aws amplifygen3 integration delete --name <integration-name>`.

## Where Amplify is the wrong tool

Amplify optimizes for shipping a full-stack web app quickly with AWS-managed defaults. That is a real advantage when your team is small or the app is the product.

It becomes a constraint when your organization already has a platform engineering stack: Terraform modules, custom IAM guardrails, VPC boundaries, shared VPC endpoints, or a Jenkins/GitLab pipeline that promotes the same artifact across accounts. In that world, "you do not need to configure IAM" means the platform team cannot review or reuse the infrastructure the way it reviews everything else. A shared backend serving several applications is also cleaner as its own service than as an Amplify backend tied to one frontend repo.

There is nothing wrong with saying no to a managed abstraction. The [LogRocket review of Amplify's advanced features](https://blog.logrocket.com/aws-amplify-a-review-of-advanced-features/) captures the trade-off well: Amplify makes frontend CI/CD and Cognito integration straightforward, but it is still a CLI-and-console-driven workflow with its own opinions. Judge it against the deployment path you already trust.

## A decision rule that holds up

- **New web app, no existing AWS platform standards, want hosting + Postgres + auth fast:** start with the new AWS Amplify (Gen 3) and `aws amplifygen3`.
- **You need typed backend definitions, AppSync/DynamoDB, or a CDK extension point:** use Amplify Gen 2 with `@aws-amplify/backend` and `npx ampx sandbox`.
- **Legacy Gen 1 app:** budget the migration before May 1, 2027; do not build new features on the old CLI.
- **Existing Gen 2 backend:** stay on Gen 2 unless you are ready to migrate data and auth; Gen 3 hosting can reuse a Gen 2 backend, but there is no documented in-place backend upgrade.
- **Strict IaC, shared networking, or multi-account promotion rules:** keep your existing CI/CD and IaC, and use Amplify Hosting only if it genuinely fits, or skip it.

Amplify is no longer one product with one learning curve. Pick the generation that matches how your team wants to own infrastructure, and the commands will stop fighting you.

Which generation is your team on today—Gen 1, Gen 2, or the new Amplify—and what pushed you toward it?
