# LocalStack Alternatives: Floci

---

Every team that runs on AWS eventually hits the same wall: the fastest place to test is the slowest, most expensive and most dangerous environment you own. A unit test finishes in milliseconds. The integration test needs credentials, a network path, a clean account and someone who remembers to delete the bucket afterwards.

A local AWS emulator closes that gap. You run a service on your laptop that speaks the AWS API, point your SDK, CLI or Terraform at it, and exercise the same calls you would make in the cloud - without the cloud.

## LocalStack alternatives at a glance

LocalStack set the pattern: one endpoint on `localhost`, your existing AWS SDKs unchanged, and the cloud out of the loop. It is no longer the only option, and the free landscape has changed. [LocalStack's pricing page](https://www.localstack.cloud/pricing) lists a free Hobby plan limited to non-commercial use with 30+ emulated services, and paid plans for commercial work.

The table below compares the tools I have run or read the documentation for. Licences, prices and service counts come from each project's own site, linked underneath.

| Tool | Licence and cost | AWS coverage (each project's own count) | Best at |
| --- | --- | --- | --- |
| [LocalStack](https://www.localstack.cloud/pricing) | Free Hobby plan, non-commercial use only; paid plans for commercial use | 30+ services on the free plan | The most established option, with broad tooling and integrations |
| [Floci](https://floci.io/) | MIT licensed, free | 138 services on port 4566, plus Azure, GCP and OCI emulators | Breadth with no account, token or licence key |
| [MiniStack](https://ministack.org/) | MIT licensed, free | 60+ services | Real Postgres, Redis and Docker containers behind the API |
| [Moto](https://docs.getmoto.org/en/latest/) | Apache-2.0, free | Python library; see its docs for the mocked services | Python unit tests that mock AWS in-process |

Two cautions before you pick. Service counts are marketing numbers from each project, not an independent audit, so check the specific service you depend on against the docs for the version you pin. And "free" has conditions: LocalStack's free plan excludes commercial use, while the MIT and Apache-2.0 projects have no such restriction.

## Free, open source, and nobody to bill

Floci has passed 32,000 stars on GitHub, and the reason is not clever marketing: it is MIT-licensed, needs no account, no auth token and no credit card. No trial window, no feature gate, no "upgrade to unlock this service" halfway through a test run.

That last part changes behaviour more than it sounds like it should. When every request costs something, you ration integration tests. When the meter cannot move, you run the whole suite, and then run it again to see if the failure was real.

## The commands don't change, only the endpoint

The emulator covers the services you actually touch: S3, SQS, DynamoDB, IAM, Lambda, RDS, EKS and more, all listening on one port, 4566.

What matters more is what does not change. Your `aws` commands, your boto3 scripts and your Terraform resources stay exactly as they are. Only the endpoint moves:

```bash
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
export AWS_DEFAULT_REGION=us-east-1
export AWS_ENDPOINT_URL=http://localhost:4566

aws s3 mb s3://receipts
aws sqs create-queue --queue-name shipping
aws dynamodb list-tables
```

`AWS_ENDPOINT_URL` is the tidy part: every `aws` command in that shell now talks to your laptop, so existing scripts and Makefiles keep working untouched. Create buckets, send messages, invoke a function, drop a table - then destroy it all and start again. Nothing leaves the machine and nothing lands on an invoice.

## Why bother when you already have a staging account?

Because staging is not a fast feedback loop. An emulator gives you things an account cannot:

- **Speed.** No round trip to a region, no cold starts of unrelated infrastructure.
- **No real credentials.** Dummy keys are enough; nothing to leak, nothing to rotate.
- **Deterministic state.** Kill the container, start it again, and the world is empty. Tests stop depending on the order they ran in.
- **Offline and CI-friendly.** It works on a plane and inside a GitHub runner.
- **Safety.** There is no chance of a `terraform destroy` aimed at the wrong workspace.

The point is not to replace the cloud. It is to move the cheap, repetitive checks closer to the developer.

## How a local emulator works

Conceptually it is the same shape as the real thing: a request router in front of service implementations, with state behind them. Floci splits it into three layers.

![Floci request flow: front door, service engines, state and lifecycle](/blogs/images/2026/12/16/floci-local-aws-emulator/floci-architecture.png)

| Layer | What it does |
| --- | --- |
| **1. Front door** (port 4566) | Reads the request, works out which service it targets, resolves the account and region, then picks the dispatcher. |
| **2. Service engines** | The implementations: in-process logic, real Docker containers for some services, and stubs that return canned answers for others. |
| **3. State and lifecycle** | Storage modes, init hooks, a console, and the safety defaults that keep a test run isolated. |

That separation explains both why it feels like AWS and where it can differ from AWS. The front door gives you the same routing and signing surface. The engines decide how faithful each service really is.

## Quickstart with Docker Compose

Run it like any other dependency. Pin the tag - `latest` in a test dependency is how a Tuesday build breaks on Wednesday.

```yaml
services:
  floci:
    image: floci/floci:2.7.0      # pin it, never latest
    ports: ["4566:4566"]
```

Then wait for it properly before your tests start. A fixed `sleep 10` is a guess; a health check loop is a fact:

```yaml
steps:
  - name: Wait for Floci
    run: |
      for i in $(seq 1 30); do
        curl -sf http://localhost:4566/_floci/health && exit 0
        sleep 1
      done
      exit 1
```

If you run the Floci CLI instead of Compose, `floci wait --timeout 60s` does the same polling and is the command the project documents for CI.

## Pointing Terraform at it

Terraform happily talks to an emulator once you tell it where the endpoints live and stop it from trying to validate the credentials against the real AWS.

```hcl
provider "aws" {
  region                      = "us-east-1"
  access_key                  = "test"
  secret_key                  = "test"
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true
  s3_use_path_style           = true

  endpoints {
    s3       = "http://localhost:4566"
    sqs      = "http://localhost:4566"
    dynamodb = "http://localhost:4566"
  }
}
```

Each flag has a job:

- `access_key` / `secret_key` - the emulator does not verify them, but the SDK still wants something to sign with.
- `skip_*` - stop the provider from calling STS, the instance metadata service or the account API, none of which exist locally.
- `s3_use_path_style` - `bucket.localhost` does not resolve; `localhost/bucket` does.
- `endpoints` - route each service you use to the front door. Anything you forget will silently try the real AWS.

The Terraform side of this post has a small working lab at [Narendrakaduru/floci-iac](https://github.com/Narendrakaduru/floci-iac): a reusable EC2 module, separate `dev` and `prod` roots, and a key pair that Terraform generates itself. It is described in the next section.

## A worked example: an EC2 instance

The lab repo [Narendrakaduru/floci-iac](https://github.com/Narendrakaduru/floci-iac) applies that provider block to compute. It has one reusable `ec2_instance` module, a `dev` root that creates the instance, and a `prod` root that keeps the module call commented out so each environment holds its own state from day one.

Only the service you use needs an endpoint. The module touches EC2 and nothing else, so the provider overrides EC2 alone:

```hcl
provider "aws" {
  region = var.aws_region

  access_key = "test"
  secret_key = "test"

  skip_credentials_validation = true
  skip_requesting_account_id  = true
  skip_metadata_api_check     = true
  skip_region_validation      = true

  endpoints {
    ec2 = var.floci_endpoint_url
  }
}
```

The key pair is the part worth copying. Terraform generates the key material, registers the public half as a key pair and writes the private half to disk, so there is no `ssh-keygen` step and no key sitting in the repository:

```hcl
resource "tls_private_key" "this" {
  algorithm = "RSA"
  rsa_bits  = 4096
}

resource "aws_key_pair" "this" {
  key_name   = var.key_name
  public_key = tls_private_key.this.public_key_openssh
}

resource "local_sensitive_file" "private_key" {
  filename        = pathexpand("~/.ssh/lab-key.pem")
  content         = tls_private_key.this.private_key_pem
  file_permission = "0400"
}
```

Two details that will bite you otherwise. The key is written to `~/.ssh/lab-key.pem` instead of the project folder because on WSL's `/mnt` drives the permission bits are ignored, and SSH refuses a key that looks world-readable. And the private key is stored in the Terraform state in plaintext - acceptable for a lab, never for a real account.

EC2 in Floci is a real container, so the emulator needs the Docker socket:

```yaml
services:
  floci:
    image: floci/floci:2.7.0
    ports: ["4566:4566"]
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
```

Then it is ordinary Terraform:

```bash
cd environments/dev
terraform init
terraform apply
terraform output        # instance id, private and public IPs, key path
```

`terraform destroy` removes the instance, and with it the generated `.pem`. Back the key up first if you want to keep using it.

## In CI, treat it like any other service

The pattern that scales: start the emulator, wait for health, run the integration tests, throw everything away. No shared state between runs, no cleanup scripts, no "please delete your resources" reminder in Slack. Combine it with the health-check step above and your pipeline stops being flaky for reasons nobody can reproduce locally.

## When a local emulator stops being enough

This is the one thing to keep straight. Practise locally, then deploy and do the final round of testing against the real account. The emulator is there to make the common case cheap, not to be the last word.

Be honest about the limits, or the first surprising production bug will be blamed on the tests.

- **API parity is never complete.** Check the supported surface for your pinned version before assuming a service behaves exactly like the real one.
- **Managed-service internals are approximations.** Things like IAM policy evaluation edge cases, throttling, eventual consistency timing or RDS/EKS internals are containers and stubs, not the real control plane.
- **Keep one real-account smoke test.** The deploy path, DNS, certificates and cross-account roles still deserve a real environment.
- **Pin and isolate.** A pinned image plus a fresh state per run is the difference between a useful emulator and a mystery.

## The habit worth building

Local-first for the fast loop, cloud for the final truth. The goal is not to avoid AWS - it is to make the common case cheap, fast and repeatable, and to spend your cloud budget on the questions only the cloud can answer.

If you would rather see the compute workflow end to end - module, key pair, dev and prod roots - it is public: [github.com/Narendrakaduru/floci-iac](https://github.com/Narendrakaduru/floci-iac).

---

Questions or corrections? [Get in touch](/#contact) - I write about the tooling I actually run.
