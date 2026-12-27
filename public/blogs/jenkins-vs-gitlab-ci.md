# Why Boring Pipelines Ship More

---

Every failed pipeline pages a human, and every human starts the same archaeology: scroll the console, guess the layer, check what changed. The difference between CI systems is not how fast they run that job - it is how many ways they let you get lost.

I have spent a lot of time in both Jenkins and GitLab CI, and the contrast is not about which one is "better". It is about what each one refuses to decide for you.

Here is what each system's defaults actually cost you, and which failure mode is cheaper to debug.

## Jenkins never says no

Jenkins will let you do almost anything. Groovy in the pipeline, a shared library that imports another shared library, an agent with a custom toolchain baked in three years ago, a plugin that patches behaviour nobody documented. That flexibility is genuinely how it survives in enterprises with strange integrations - the build that talks to a mainframe, the deploy that needs a specific old binary.

And that is exactly the problem. Every choice is yours, so every choice is yours to maintain:

- **Plugin drift.** You pin versions in `plugins.txt`, then someone installs one from the UI. Now the controller and the update plan disagree.
- **Agent snowflakes.** A workspace with a cached credential, a stale Node version, a disk that is 90% full of old builds.
- **Pipeline sprawl.** Ten teams, ten styles. One uses `sh` steps, one writes Groovy classes, one wraps everything in a shared library that only its author understands.

The failure mode is not a crash. It is the slow afternoon: one plugin update, one broken agent, one build that was fine yesterday.

The worst Jenkins afternoon starts innocently: someone updates a plugin from the UI. The next build fails somewhere that has nothing to do with the code change. The first job is not diagnosis - it is stopping the bleeding. Pin the plugin back, rerun, get the pipeline green. Only then do you hunt the conflicting pair: the new plugin version against an old agent image, or a shared library that assumed the old behaviour. Roll back from `plugins.txt`, not from memory.

After that afternoon, the routine changes: no UI updates, plugin versions in Git, and a staging controller that tests upgrades before production sees them.

For all that freedom, the everyday pipeline is usually plain declarative Jenkins:

```groovy
pipeline {
  agent any // needs node + docker on the agent
  environment { IMAGE = 'registry.example.com/api' }
  stages {
    stage('Test') {
      steps {
        sh 'npm ci'
        sh 'npm run lint'
        sh 'npm test'
      }
    }
    stage('Build') {
      when { branch 'main' }
      steps {
        sh 'docker build -t "$IMAGE:$GIT_COMMIT" .'
      }
    }
  }
}
```

Compare it with the GitLab YAML later in this post: the work is similar. The difference is everything around it - which plugins have to exist, which agent has to be online, and how many of those decisions you now own.

## GitLab says no often

GitLab CI starts from the opposite default: a stage model, a YAML schema with rules, runners that are supposed to be disposable, and fewer knobs on purpose. It will not let you bend the pipeline into a general-purpose program without effort, and that is a feature.

Fewer plugins. Fewer surprises. The [`.gitlab-ci.yml`](https://docs.gitlab.com/ci/) for a normal service is short enough to read in one screen:

```yaml
stages: [test, build]

test:
  stage: test
  image: node:22
  script:
    - npm ci
    - npm run lint
    - npm test

build:
  stage: build
  image: docker:27
  services: [docker:27-dind]
  variables:
    DOCKER_HOST: tcp://docker:2375
    DOCKER_TLS_CERTDIR: ""
  script:
    - docker build -t "$CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA" .
    - docker push "$CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA"
  rules:
    - if: $CI_COMMIT_BRANCH == "main"
```

That is the whole pipeline. It is boring, and boring is the point: a pipeline you can read in full is a pipeline you can reason about at 2am.

## The trade, side by side

| | Jenkins | GitLab CI |
| --- | --- | --- |
| Default posture | Anything is possible | The common path is the path |
| Extension model | Plugins and Groovy | YAML features, includes, components |
| Failure mode | Drift: agents, plugins, styles | Constraints: the odd integration is painful |
| Upgrade risk | High - plugins are the product | Low - it is one versioned platform |
| What it costs you | Your attention, continuously | Some flexibility, on day one |
| Best at | Weird, heterogeneous, long-lived enterprise flows | Teams that want to ship a product |

Neither column is a verdict. Jenkins is the right answer when your pipeline has to integrate with something that predates YAML. GitLab is the right answer when nobody wants to own a CI platform as a side quest.

## Make Jenkins boring anyway

If you are staying on Jenkins - and plenty of teams have to - the job is not "use every feature". It is to add constraints Jenkins will not add for you:

1. **Configuration as code.** [JCasC](https://plugins.jenkins.io/configuration-as-code/) for the controller, `plugins.txt` for the plugin set, and no UI changes. If it is not in Git, it does not exist.
2. **Ephemeral agents.** Kubernetes or EC2 agents that are created per build and thrown away. No snowflakes, no cached credentials.
3. **Declarative pipelines only.** `pipeline { agent; stages { ... } }` with a small, tested shared library. Groovy is a tool, not a hobby.
4. **Pin and test upgrades.** A staging Jenkins that runs the same jobs with the proposed plugin versions before production sees them.
5. **Treat the pipeline as code with tests.** Library functions deserve unit tests as much as application code.

Do that well and Jenkins stops being an adventure. It becomes a platform with sharp edges that you have filed down on purpose. It is the same shift I wrote about in [The Next DevOps Skill Isn't a Tool](/blog/devops-beyond-tooling/): the value moves from operating the machinery to designing the constraints around it.

## Make GitLab flexible where it matters

The mirror image: GitLab is opinionated, but not rigid. When the standard stages do not fit, extend deliberately - `include:` a shared template, build a CI component, or use a custom runner image. The rule is the same as in Jenkins: every deviation is something you now own.

## The habit worth building

Boring pipelines ship products. Exciting pipelines page humans.

The exciting pipeline is the one where the deploy works differently from the last one, where the agent has a secret, where the plugin upgrade is a Tuesday surprise. The boring pipeline is the one where you merge and go back to writing features, because the path is obvious and the failure output tells you where it broke.

When you choose a CI system - or defend the one you have - ask which failure mode you would rather debug: the drift of infinite options, or the wall of an opinion you did not choose. Then pick the one whose wall you can live with. The rest is discipline, and discipline is portable.

Which one pages you more: Jenkins or GitLab? I am genuinely curious which failure has cost other engineers more.

---

*I'm Narendra Kaduru, a DevOps and cloud engineer working with Jenkins, Ansible, Kubernetes and AWS. I write about CI/CD, DevSecOps and where AI actually fits in delivery.*
