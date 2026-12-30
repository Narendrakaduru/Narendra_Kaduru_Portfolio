import { toDateTime } from "../../utils/date.js";

const posts = [
  {
    id: 1,
    slug: "getting-started-with-devops",
    title: "Getting Started with DevOps",
    image: "/blogs/images/2025/08/18/getting-started-with-devops/cover.png",
    date: "August 18, 2025",
    read_time: "2",
    excerpt: "Kicking off my DevOps blog series! Here’s a quick guide to the essential tools and technologies every DevOps enthusiast should know.",
    tag: "General"
  },
  {
    id: 2,
    slug: "vagrant-cli",
    title: "Vagrant Command-Line Interface",
    image: "/blogs/images/2025/08/19/vagrant-cli/cover.png",
    date: "August 19, 2025",
    read_time: "4",
    excerpt: "Vagrant Command-Line interface through which almost all interaction with Vagrant is done.",
    tag: "Vagrant"
  },
  {
    id: 3,
    slug: "vagrant-installation-on-ubuntu",
    title: "Install Vagrant on Ubuntu",
    image: "/blogs/images/2025/08/19/vagrant-installation-on-ubuntu/cover.png",
    date: "August 19, 2025",
    read_time: "2",
    excerpt: "Learn how to install and set up Vagrant on Ubuntu step-by-step for managing development environments with ease.",
    tag: "Vagrant"
  },
  {
    id: 4,
    slug: "vagrant-with-docker-provider",
    title: "Vagrant with the Docker Provider",
    image: "/blogs/images/2025/08/20/vagrant-with-docker-provider/cover.png",
    date: "August 20, 2025",
    read_time: "2",
    excerpt: "Discover how to use Vagrant with Docker as a provider to quickly spin up and manage containerized environments with ease.",
    tag: "Vagrant"
  },
  {
    id: 5,
    slug: "vagrant-virtualbox-provider",
    title: "Vagrant with the VirtualBox Provider",
    image: "/blogs/images/2025/08/20/vagrant-virtualbox-provider/cover.png",
    date: "August 20, 2025",
    read_time: "2",
    excerpt: "Learn how to use Vagrant with the VirtualBox provider to create and manage full virtual machines for reproducible development environments.",
    tag: "Vagrant"
  },
  {
    id: 6,
    slug: "vagrant-virtualbox-custom-settings",
    title: "VirtualBox VM Settings in Vagrant",
    image: "/blogs/images/2025/08/20/vagrant-virtualbox-custom-settings/cover.png",
    date: "August 20, 2025",
    read_time: "2",
    excerpt: "Configure VirtualBox memory, CPUs and the VM name for your Vagrant boxes.",
    tag: "Vagrant"
  },
  {
    id: 7,
    slug: "vagrant-virtualbox-advanced-settings",
    title: "Advanced VirtualBox Settings in Vagrant",
    image: "/blogs/images/2025/08/20/vagrant-virtualbox-advanced-settings/cover.png",
    date: "August 20, 2025",
    read_time: "3",
    excerpt: "Customize VirtualBox clipboard, drag-and-drop, VRAM and provisioning in Vagrant.",
    tag: "Vagrant"
  },
  {
    id: 8,
    slug: "server-naming-convention",
    title: "Server Naming Convention Examples",
    image: "/blogs/images/2025/08/20/server-naming-convention/cover.png",
    date: "August 20, 2025",
    read_time: "3",
    excerpt: "Name servers consistently with examples like PWAPPSRV003: type, OS brand, function and number.",
    tag: "Networking"
  },
  {
    id: 9,
    slug: "vagrant-shell-provisioner",
    title: "Vagrant Shell Provisioner Guide",
    image: "/blogs/images/2025/08/21/vagrant-shell-provisioner/cover.png",
    date: "August 21, 2025",
    read_time: "3",
    excerpt: "Run inline and external shell scripts inside a Vagrant VM with the shell provisioner.",
    tag: "Vagrant"
  },
    {
    id: 10,
    slug: "vagrant-file-provisioner",
    title: "Vagrant File Provisioner Guide",
    image: "/blogs/images/2025/08/21/vagrant-file-provisioner/cover.png",
    date: "August 21, 2025",
    read_time: "3",
    excerpt: "Copy files and directories into a Vagrant VM, then combine them with shell scripts.",
    tag: "Vagrant"
  },
  {
    id: 11,
    slug: "vagrant-ansible-provisioner",
    title: "Vagrant Ansible Provisioner Guide",
    image: "/blogs/images/2025/08/22/vagrant-ansible-provisioner/cover.png",
    date: "August 22, 2025",
    read_time: "3",
    excerpt: "Run Ansible playbooks automatically when a Vagrant VM boots, with a simple example.",
    tag: "Vagrant"
  },
  {
    id: 12,
    slug: "yaml-made-simple",
    title: "YAML Made Simple: Beginner's Guide",
    image: "/blogs/images/2025/08/24/yaml-made-simple/cover.png",
    date: "August 24, 2025",
    read_time: "4",
    excerpt: "Learn YAML basics and advanced features with real examples, plus mistakes to avoid.",
    tag: "Yaml"
  },
  {
    id: 13,
    slug: "vagrant-multivm-setup",
    title: "Multi-VM Lab with Vagrant",
    image: "/blogs/images/2025/08/25/vagrant-multivm-setup/cover.png",
    date: "August 25, 2025",
    read_time: "3",
    excerpt: "Build a multi-VM lab with Vagrant: networking, provisioning and a ready-to-use Vagrantfile.",
    tag: "Vagrant"
  },
  {
    id: 14,
    slug: "install-ansible-using-pip",
    title: "Install Ansible on Ubuntu Using pip",
    image: "/blogs/images/2025/08/26/install-ansible-using-pip/cover.png",
    date: "August 26, 2025",
    read_time: "3",
    excerpt: "Install Ansible with pip on Ubuntu, configure inventory and SSH keys, and run your first command.",
    tag: "Ansible"
  },
  {
    id: 15,
    slug: "ansible-apt-module",
    title: "Mastering the Ansible apt Module",
    image: "/blogs/images/2025/08/26/ansible-apt-module/cover.png",
    date: "August 26, 2025",
    read_time: "2",
    excerpt: "Learn how to use the Ansible apt module to automate package management on Debian and Ubuntu systems.",
    tag: "Ansible"
  },
  {
    id: 16,
    slug: "ansible-yum-module",
    title: "Mastering the Ansible yum Module",
    image: "/blogs/images/2025/08/27/ansible-yum-module/cover.png",
    date: "August 27, 2025",
    read_time: "2",
    excerpt: "Manage packages on CentOS and RHEL with the Ansible yum module: parameters, examples and best practices.",
    tag: "Ansible"
  },
  {
    id: 17,
    slug: "ansible-package-module",
    title: "Manage Packages with Ansible",
    image: "/blogs/images/2025/08/29/ansible-package-module/cover.png",
    date: "August 29, 2025",
    read_time: "4",
    excerpt: "Use the Ansible package module across OS families, install several packages at once and remove them.",
    tag: "Ansible"
  },
  {
    id: 18,
    slug: "ansible-service-module",
    title: "Ansible Service Module Examples",
    image: "/blogs/images/2025/08/29/ansible-service-module/cover.png",
    date: "August 29, 2025",
    read_time: "4",
    excerpt: "Start, stop and restart services with the Ansible service module, using real playbook examples.",
    tag: "Ansible"
  },
  {
    id: 19,
    slug: "ansible-systemd-module",
    title: "Manage Systemd Services with Ansible",
    image: "/blogs/images/2025/08/29/ansible-systemd-module/cover.png",
    date: "August 29, 2025",
    read_time: "4",
    excerpt: "Manage systemd units with Ansible: start, enable, mask and reload services during rolling updates.",
    tag: "Ansible"
  },
  {
    id: 20,
    slug: "ansible-user-module",
    title: "Automate Users with Ansible",
    image: "/blogs/images/2025/08/30/ansible-user-module/cover.png",
    date: "August 30, 2025",
    read_time: "5",
    excerpt: "Create, modify and delete users with the Ansible user module, including groups, SSH keys and passwords.",
    tag: "Ansible"
  },
  {
    id: 21,
    slug: "ansible-file-module",
    title: "Manage Files with Ansible",
    image: "/blogs/images/2025/09/02/ansible-file-module/cover.png",
    date: "September 2, 2025",
    read_time: "3",
    excerpt: "Manage files, directories, permissions and symlinks with the Ansible file module.",
    tag: "Ansible"
  },
  {
    id: 22,
    slug: "linux-networking-commands",
    title: "20 Linux Networking Commands",
    image: "/blogs/images/2025/09/03/linux-networking-commands/cover.png",
    date: "September 3, 2025",
    read_time: "3",
    excerpt: "Twenty essential Linux networking commands for beginners: interfaces, routes, DNS, ports and connectivity.",
    tag: "Linux"
  },
  {
    id: 23,
    slug: "ansible-copy-module",
    title: "Copy Files with Ansible",
    image: "/blogs/images/2025/09/05/ansible-copy-module/cover.png",
    date: "September 5, 2025",
    read_time: "6",
    excerpt: "Copy files and directories to remote hosts with the Ansible copy module, or use template instead.",
    tag: "Ansible"
  },
  {
    id: 24,
    slug: "ansible-unarchive-module",
    title: "Ansible Archive vs Unarchive",
    image: "/blogs/images/2025/09/05/ansible-unarchive-module/cover.png",
    date: "September 5, 2025",
    read_time: "6",
    excerpt: "Compress and extract archives with Ansible: archive vs unarchive, examples and a full playbook.",
    tag: "Ansible"
  },
  {
    id: 25,
    slug: "ansible-error-handling",
    title: "Ansible Error Handling",
    image: "/blogs/images/2025/09/05/ansible-error-handling/cover.png",
    date: "September 5, 2025",
    read_time: "3",
    excerpt: "Handle failures with register, failed_when and block/rescue/always in Ansible, with examples.",
    tag: "Ansible"
  },
  {
    id: 26,
    slug: "ansible-docker-image-module",
    title: "Manage Docker Images with Ansible",
    image: "/blogs/images/2025/09/09/ansible-docker-image-module/cover.png",
    date: "September 9, 2025",
    read_time: "3",
    excerpt: "Build, pull, archive and load Docker images with the Ansible docker_image module.",
    tag: "Ansible"
  },
  {
    id: 27,
    slug: "ansible-docker-container-module",
    title: "Manage Docker Containers with Ansible",
    image: "/blogs/images/2025/09/09/ansible-docker-container-module/cover.png",
    date: "September 9, 2025",
    read_time: "5",
    excerpt: "Run, stop, restart and remove containers with the Ansible docker_container module.",
    tag: "Ansible"
  },
  {
    id: 28,
    slug: "ansible-aws-ec2-instance",
    title: "Provision EC2 with Ansible",
    image: "/blogs/images/2025/09/09/ansible-aws-ec2-instance/cover.png",
    date: "September 9, 2025",
    read_time: "5",
    excerpt: "Launch, stop, start and terminate EC2 instances with Ansible, including credentials and Boto3 setup.",
    tag: "Ansible"
  },
  {
    id: 29,
    slug: "ansible-roles-and-galaxy",
    title: "Ansible Roles & Galaxy",
    image: "/blogs/images/2025/09/10/ansible-roles-and-galaxy/cover.png",
    date: "September 10, 2025",
    read_time: "3",
    excerpt: "Structure reusable automation with Ansible roles and share them through Galaxy, with an Nginx example.",
    tag: "Ansible"
  },
  {
    id: 30,
    slug: "ansible-vault",
    title: "Secure Secrets with Ansible Vault",
    image: "/blogs/images/2025/09/11/ansible-vault/cover.png",
    date: "September 11, 2025",
    read_time: "3",
    excerpt: "Encrypt secrets with Ansible Vault: create, edit and run playbooks that use encrypted files.",
    tag: "Ansible"
  },
  {
    id: 31,
    slug: "lwc-performance-optimization-10-mistakes",
    title: "10 LWC Performance Mistakes",
    image: "/blogs/images/2026/10/07/lwc-performance-optimization-10-mistakes/cover.png",
    date: "October 7, 2026",
    read_time: "12",
    excerpt: "Avoid ten common Lightning Web Components mistakes around Apex calls, caching, SOQL and rendering.",
    tag: "Salesforce"
  },

  {
    id: 32,
    slug: "devops-beyond-tooling",
    title: "The Next DevOps Skill Isn't a Tool",
    image: "/blogs/images/2026/12/15/devops-beyond-tooling/cover.png",
    date: "December 15, 2026",
    read_time: "6",
    excerpt: "Tools rotate, the mission does not. Notes on platform engineering, reliability and AI-assisted operations.",
    tag: "General"
  },

  {
    id: 33,
    slug: "floci-local-aws-emulator",
    title: "LocalStack Alternatives: Floci",
    image: "/blogs/images/2026/12/16/floci-local-aws-emulator/cover.png",
    date: "December 16, 2026",
    read_time: "10",
    excerpt: "How Floci, MiniStack, Moto and LocalStack compare on licence, cost and coverage for local AWS tests.",
    tag: "General"
  },
  {
    id: 34,
    slug: "dumb-vs-agentic-pipelines",
    title: "Agentic Pipelines: Tools, Not a Terminal",
    image: "/blogs/images/2026/12/19/dumb-vs-agentic-pipelines/cover.png",
    date: "December 19, 2026",
    read_time: "9",
    excerpt: "Scripts execute, agents investigate. Keep the deterministic pipeline and add a scoped MCP tool surface for triage, with guardrails that cap blast radius.",
    tag: "DevOps"
  },
  {
    id: 35,
    slug: "jenkins-vs-gitlab-ci",
    title: "Why Boring Pipelines Ship More",
    image: "/blogs/images/2026/12/21/jenkins-vs-gitlab-ci/cover.png",
    date: "December 21, 2026",
    read_time: "7",
    excerpt: "Jenkins vs GitLab CI: Jenkins never says no, GitLab says no often. What each system's defaults cost you, and how to make Jenkins boring on purpose.",
    tag: "DevOps"
  },
  {
    id: 36,
    slug: "aws-amplify-gen-2-vs-gen-3",
    title: "AWS Amplify in 2026: Gen 2 vs Gen 3",
    image: "/blogs/images/2026/12/25/aws-amplify-gen-2-vs-gen-3/cover.png",
    date: "December 25, 2026",
    read_time: "11",
    excerpt: "AWS Amplify is now three products. A practical DevOps guide to Gen 1 end of life, Gen 2 TypeScript backends, and the new Gen 3 CLI.",
    tag: "DevOps"
  },
  {
    id: 37,
    slug: "devops-mcp-servers-pick-by-job",
    title: "DevOps MCP Servers: Pick by Job, Not Hype",
    image: "/blogs/images/2026/12/27/devops-mcp-servers-pick-by-job/cover.png",
    date: "December 27, 2026",
    read_time: "14",
    excerpt: "Ten DevOps MCP servers grouped by job, with the guardrails that matter: scoped identities, read-only defaults, denied Secrets and smaller tool lists.",
    tag: "DevOps"
  },
  {
    id: 38,
    slug: "rustyfiles-a-faster-calmer-file-manager",
    title: "Rustyfiles: A Faster, Calmer File Manager",
    image: "/blogs/images/2026/12/28/rustyfiles-a-faster-calmer-file-manager/cover.png",
    date: "December 28, 2026",
    read_time: "15",
    excerpt: "Rustyfiles is a free, MIT-licensed file manager with add-ons for downloads, cloud drives, tasks and terminals. How it avoids Explorer freezes.",
    tag: "General"
  },
  {
    id: 39,
    slug: "kiri-vs-docker-desktop-windows",
    title: "Kiri vs Docker Desktop on Windows",
    image: "/blogs/images/2026/12/30/kiri-vs-docker-desktop-windows/cover.png",
    date: "December 30, 2026",
    read_time: "14",
    excerpt: "Kiri is a free, Apache-2.0 Docker-compatible runtime in beta on Windows. Test plan, limits and verdict: can it replace Docker Desktop?",
    tag: "DevOps"
  },
  {
    id: 40,
    slug: "docker-sandboxes-ai-agents",
    title: "Docker Sandboxes: A VM for AI Agents",
    image: "/blogs/images/2026/12/31/docker-sandboxes-ai-agents/cover.png",
    date: "December 31, 2026",
    read_time: "13",
    excerpt: "Docker Sandboxes put each AI coding agent in a microVM with its own kernel, Docker engine and network rules. How it works, and how to try it on Windows.",
    tag: "DevOps"
  },
];

// Normalize source data once so every consumer gets the same types.
const blogs = posts.map((post) => {
  const readTime = Number.parseInt(post.read_time, 10);

  return {
    ...post,
    read_time: Number.isFinite(readTime) ? readTime : post.read_time,
    publishedAt: toDateTime(post.date) ?? null,
    // Optional editorial "updated" date; freshness metadata falls back to the
    // publish date when it is absent.
    updatedAt: toDateTime(post.updated) ?? null,
  };
});

// Shared ordering so the app, the static generator and the README updater all
// sort by the normalized UTC date instead of re-parsing display dates.
export const byNewest = (a, b) =>
  new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0);

// Related articles: same category first, then the most recent others. Shared
// by the app and the build-time static pages so both always agree.
export function getRelatedPosts(post, count = 2) {
  const others = blogs.filter((p) => p.slug !== post.slug);
  const sameTag = others.filter((p) => p.tag === post.tag).sort(byNewest);
  const rest = others.filter((p) => p.tag !== post.tag).sort(byNewest);
  return [...sameTag, ...rest].slice(0, count);
}

export default blogs;
