---
layout: experiment
title: Two clients, one llama.cpp server
description: "Lab experiment 02: what a second llama.cpp slot does to latency and context with two concurrent clients."
permalink: /lab/llm-inference-concurrency/
markdown_variant: true
image: /assets/images/photos/monitor.jpg
photo: { name: posters, w: 1600, h: 900, alt: "Two posters on a wall. One says Go to bed, the coffee's on. The other shows this experiment's four latencies as bars." }
experiment: "02"
date: 2026-12-16
workload: ai
slot: inference concurrency
question: Two clients call at once. Should the second one wait?
answer: "No, not for short requests. With two slots the slower request finished 44.1% sooner. The faster one took 11.5% longer, and each slot had half the context."
chart:
  title: Mean request latency, seconds
  max: 2.964
  groups:
    - name: One slot
      bars:
        - { name: Faster request, value: 1.485 }
        - { name: Slower request, value: 2.964 }
    - name: Two slots
      live: true
      bars:
        - { name: Faster request, value: 1.656 }
        - { name: Slower request, value: 1.656 }
---

**With two slots, the slower request finished 44.1% sooner on average. The faster one took 11.5% longer. Keeping the total context at 8192 tokens left each slot with 4096.**

## Question

When two clients call the same llama.cpp server at the same moment, is it better to give each one a slot or to let the second one wait?

## Setup

I ran Qwen2.5-3B-Instruct (GGUF, `Q4_K_M`) on llama.cpp under Ubuntu 26.04.1 in WSL2 on Windows 11. The machine had a Ryzen 7 7800X3D, 32 GB of RAM and an RTX 4070 Ti with 12 GB of VRAM.

I kept the total context at 8192 tokens and changed `--parallel` from 1 to 2. In each round, two clients sent the same short prompt at the same time, with a limit of 256 output tokens.

I ran 10 rounds per setup and dropped the first pair as a warm-up. For each of the remaining nine pairs, I recorded which HTTP response finished first and which finished last. I averaged those times separately, regardless of which client finished first.

## Results

| | One slot | Two slots | Change |
|---|---|---|---|
| Faster request, mean | 1.485 s | 1.656 s | +11.5% |
| Slower request, mean | 2.964 s | 1.656 s | −44.1% |
| Context per slot | 8192 tokens | 4096 tokens | halved |
| HTTP errors | 0 | 0 | none |

[Download the aggregate results as CSV](/lab/data/02-llm-inference-concurrency.csv)

## What I take from it

I'd use two slots for these requests. With one slot I could see one request running and the other waiting. With two, I gave up 170 ms on the first answer and got the last one 1.3 seconds sooner.

If I needed 8192 tokens per request, I'd check how much GPU memory I had left before going back to one slot. In a follow-up I kept both slots and doubled the total context to 16384. The three GPU buffers I measured grew by 292 MiB in total. The short prompts still took about 1.66 seconds. I'd run the test again with a long prompt before promising anyone that latency.

## Limits

I measured the time to the full HTTP response for two clients on one machine. I didn't measure time to first token or record the exact llama.cpp build. I couldn't verify the output token count for the run with 4096 tokens per slot, so I can't infer each client's decoding speed from these times.
