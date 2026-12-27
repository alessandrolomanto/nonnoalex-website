---
layout: post
workload: ai
slot: operator
title: Building My Own Kubernetes Operator for OpenClaw
---

I've been playing with [OpenClaw](https://openclaw.ai/), an open-source AI agent platform, and I liked how easy it was to start with Docker Compose. But I wanted to run it on Kubernetes, from a single YAML file. So I built my own operator.

---

## Why Build an Operator?

Could I just write a bunch of Kubernetes manifests and call it a day? Sure. But where's the fun in that?

An operator watches a Custom Resource and reconciles the actual state of the cluster to match the desired state. If something drifts, it fixes it. If you change the config, it rolls out the update. It's also a good study project if you want to understand how controllers work.

## What the Operator Does

You write one YAML, an `OpenClawInstance`, and the operator creates:

- **ConfigMap** with your `openclaw.json` (with smart merge so agents don't lose runtime changes)
- **PersistentVolumeClaims** for data and Ollama models
- **Ollama** deployed as a separate StatefulSet with its own storage
- **Gateway StatefulSet** with init containers that install tools via `apt-get`
- **CLI sidecar** for interactive TUI access
- **Services** to expose everything inside the cluster

## Installing the Operator

There are a few ways. Pick your favourite.

**Raw manifest:**
```bash
kubectl apply -f https://raw.githubusercontent.com/alessandrolomanto/openclaw-operator/main/dist/install.yaml
```

Once the operator is running, you'll see it in the `openclaw-operator-system` namespace:
```bash
kubectl get pods -n openclaw-operator-system
```

## Deploying an OpenClaw Instance

First, create a secret with your API keys:

```bash
kubectl create secret generic openclaw-api-keys \
  --from-literal=ANTHROPIC_API_KEY=sk-your-key
```

Then apply your instance:

```yaml
apiVersion: openclaw.nonnoalex.dev/v1alpha1
kind: OpenClawInstance
metadata:
  name: my-agent
spec:
  image:
    repository: ghcr.io/openclaw/openclaw
    tag: latest

  config:
    mergeMode: merge
    raw:
      gateway:
        port: 18789
        mode: local
        bind: lan

  envFrom:
    - secretRef:
        name: openclaw-api-keys

  tools:
    - jq
    - curl

  storage:
    size: 20Gi

  ollama:
    enabled: true
    storage:
      size: 50Gi

  cli:
    enabled: true
```

After a minute or so:

```bash
kubectl get openclawinstance
# NAME       PHASE     READY   GATEWAY                        AGE
# my-agent   Running   True    my-agent.default.svc:18789     2m
```

The operator created the ConfigMap, the PVCs, the Ollama StatefulSet with its Service, and the Gateway StatefulSet with its init containers and CLI sidecar. If one of them drifts, it puts it back.

## Accessing the CLI and onboard

The CLI sidecar sits inside the gateway pod, sharing the same network and volumes. You can attach to it:

```bash
kubectl exec -it my-agent-0 -c cli -- openclaw onboard
```

From here you get the full OpenClaw TUI, where you create agents, chat and manage workspaces. The tools you specified in the CR (`jq`, `curl`) are available too, installed at boot by the init container. You need them if you write custom skills for your agent. The official Docker image doesn't include them, and without the init container you would need a custom Dockerfile.

## Interacting with Ollama

Ollama runs as a separate StatefulSet with its own PVC for model persistence. The gateway is already configured to talk to it at `http://my-agent-ollama:11434`. You have two options for using models.

### Using cloud models

If you don't have a beefy GPU but still want to use Ollama as a provider, you can use cloud-hosted models. First, sign in to your Ollama account:

```bash
kubectl exec -it my-agent-ollama-0 -- ollama signin
```

Then pull a cloud model:

```bash
kubectl exec -it my-agent-ollama-0 -- ollama pull minimax-m2.7:cloud
```

Cloud models run remotely. Your Ollama pod only proxies the requests, so your cluster needs no GPU or extra memory.

### Using local models

If your nodes have enough resources (or a GPU), you can run models locally:

```bash
kubectl exec -it my-agent-ollama-0 -- ollama pull llama3.2
```

The model gets stored on the PVC, so it survives pod restarts. Keep in mind that local models need enough memory on the node. You set those limits in the `ollama.resources` section of the CR.

## Using the Dashboard

OpenClaw comes with a web dashboard for managing agents visually. To access it from your local machine, port-forward the gateway service:

```bash
kubectl port-forward svc/my-agent 18789:18789
```

Then grab the authentication token from the CLI sidecar:

```bash
kubectl exec -it my-agent-0 -c cli -- openclaw dashboard
```

This prints a URL with the token, something like `http://localhost:18789/dashboard?token=...`. Open it in your browser and you're in. From the dashboard you can create agents, configure models, manage workspaces, and watch running sessions.

![OpenClaw Dashboard](/assets/images/openclaw-dashboard.png)

## Interacting with Ollama (you can skip this step if you want to use directly your onboarded model)

Ollama runs as a separate StatefulSet with its own PVC for model persistence. You can pull models directly:

```bash
kubectl exec -it my-agent-ollama-0 -- ollama pull llama3.2
```

The model gets stored on the PVC, so it survives pod restarts. The gateway is already configured to talk to Ollama at `http://my-agent-ollama:11434`.

The full source is on GitHub: [alessandrolomanto/openclaw-operator](https://github.com/alessandrolomanto/openclaw-operator)

---

If you're thinking about building your own operator, just start. Pick something you use, read the [Kubebuilder book](https://book.kubebuilder.io/), and scaffold your first CRD. The best way to learn Kubernetes internals is to extend it.
