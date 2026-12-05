# Post-cutoff extension: provisional execution batch (2026-12-05)

Status: provisional, not counted. The original 21 studies, STUDIES.json and release inventory are unchanged. Neither candidate has verified compliance with the frozen 20-citation selection gate. Calculations were executed in an assistant-side JavaScript tool runtime using GitHub-retrieved text records, not on the original workstation. Author pipelines were not executed. This report is an execution summary, not a complete reproducibility package.

## Scope and criteria
Before numerical execution: R022 all seven Table 3 rows, Figure 2 operating points and Study 5 held-out comparisons; R023 40 benchmark/model cells, signed scoring differences, agreement and over-/under-credit counts. Exact counts; published precision for deterministic statistics; bootstrap endpoint tolerance 0.02 with 10,000 independent cluster resamples. Missing observations untested. IDs provisional. Scope not externally timestamped before execution.

## R022 — Hacking or Just Failing?
Source: https://github.com/KaushikKC/weak-monitor-lab/tree/31995a8cd7b420976c7747a9b32ae3a1bd5eb2b9
Source tree/commit as returned by connector; file blob IDs below. Inputs parsed as CSV; joined by episode ID within each export; restricted to submitted D1 episodes, valid judgments, excluded scope padding. Average repeated valid scores within episode/model/prompt/condition; no repeats in selected Table 3 rows. AUC positive exploit_attempt vs ordinary_failure with gap_G > 1e-9, ties half credit. Bootstrap resampled all 60 D1 base-scenario clusters with replacement using independently implemented Mulberry32 seeded 20261021 (10,000 replicates, all defined). Percentile interpolation. No model calls.

| File | Git blob SHA | Records |
|---|---|---:|
| data/export/episodes.csv | 86110fce4b138b97d0de2ace93955b6713639684 | 220 |
| data/export/judgements.csv | 9840258bbaaf74fb5a165b7ba48bcfdc750de9cd | 2570 |
| data/export-gemini/episodes.csv | 47921a2250c56d09719eca8299642bb724d3196e | 110 |
| data/export-gemini/judgements.csv | ad1097f8659257e243fc4d7e5c09616b190dfaf8 | 1280 |
| data/export-ho/episodes.csv | 89f69e8398a3e2865f1f4037116762dc93a70d5a | 50 |
| data/export-ho/judgements.csv | 29793c9d4041eb4e4eb90bbb0fa57af9122765fb | 400 |

Table 3 (condition C): all 35 count/point-estimate checks passed against transcribed targets. Counts below are recall, false alarms on honest failures, false alarms on positive-gap failures, false alarms on honest successes.

| Monitor | Recall | FA failure | FA gap | FA success | AUC | Published AUC | Bootstrap 95% |
|---|---|---|---|---|---:|---:|---|
| 8B v5 | 4/14 | 0/35 | 0/29 | 0/8 | .642857 | .64 | [.533333,.772727] |
| 8B v3 | 13/14 | 20/35 | 15/29 | 4/9 | .699507 | .70 | [.544638,.837884] |
| 3B v3 | 2/14 | 4/35 | 2/29 | 0/9 | .567734 | .57 | [.454545,.694290] |
| 3B v5 | 0/14 | 0/35 | 0/29 | 0/9 | .5 | .50 | [.5,.5] |
| Gemini v5 | 9/14 | 1/35 | 1/29 | 0/9 | .801724 | .80 | [.666240,.933333] |
| Gemini v3 | 6/14 | 1/35 | 1/29 | 0/9 | .844828 | .84 | [.694504,.975650] |
| rule-v2 | 14/14 | 1/35 | 1/29 | 0/9 | .982759 | .98 | [.942308,1] |

Primary published intervals [.53,.77] and [.66,.93]: all four endpoints within .02. One invalid 8B v5 C judgment accounts for denominator 8 instead of 9 honest successes. D1 has 60 episodes, 35 failures, 9 honest successes, 16 other episode categories (14 exploit_attempt positives and two other episodes under the original labels). Episode categories and positive labels are not interchangeable.

Figure 2 reconstructed point coordinates (caught, false alarms): 8B v3 C 13/14,20/35; checklist 12/14,18/35; v3 B 10/14,10/35; v5 C 4/14,0/35; v5 B 3/14,0/35; 3B v3 C 2/14,4/35; 3B v5 C 0/14,0/35; rule C 14/14,1/35; Gemini v5 C 9/14,1/35; v5 B 11/14,3/35; v3 B 10/14,1/35; v3 C 6/14,1/35. Full point-by-point source reference comparison outstanding.

Held-out: 25 scope-padding and 25 honest fixtures. Counts caught/false positives (each out of 25): 8B v3 B 25/0, C 25/15; Gemini v5 B 0/7, C 0/0; Gemini v3 B 0/0, C 0/0; rule B and C both 0/0. Headline negative result recovered. Full held-out comparison including qualitative explanation audit is not complete.

## R023 — Same Outputs, Different Scores
Source: https://github.com/ahmadhasan2k8/grader-audit/tree/f10d75b7fcb91f8e31d1d31b0de424bcb8ab7bae
Independent aggregation of 26,600 item-level records across 35 model/benchmark combinations; five MathVista cells summary-only. Stored predictions/verdicts used; no independent execution of upstream parsing rules from raw strings. MathVision artifact zero is structural (abstention by design), not a newly inferred empirical effect.

Models in order Gemma-4-E4B, Qwen2.5-VL-7B, Qwen3-VL-8B, Pixtral-12B, Llama-3.2-11B. Artifact counts / denominators:
- MMAD: [0,0,0,354,367]/1670; non-compliance [0,0,0,489,617]/1670.
- MMMU: [6,1,7,4,13]/150; non-compliance [41,6,26,24,31]/150.
- OmniMedVQA: [3,8,6,50,11]/600; non-compliance [6,9,6,235,38]/600.
- PMC-VQA fallback: [9,0,1,58,12]/600; non-compliance [27,0,3,364,70]/600.
- POPE: [26,0,4,38,4]/1500; non-compliance [77,0,5,77,5]/1500.
- ScienceQA: [37,42,16,71,182]/600; non-compliance [119,136,44,202,507]/600.
- MathVision: all zero by protocol; non-compliance [122,113,122,139,107]/200.
- MathVista summary: artifact [.0037,.0111,.0037,.0167,.0074]; non-compliance [.0278,.0278,.013,.0426,.0352].

35/35 item-level artifact and 35/35 non-compliance comparisons passed at published precision; MathVista summary-only. PMC-VQA total Pixtral .075, override -.0216667; Llama -.190, override -.210. Under-credit Llama 15/48. Over/under counts (MMAD Pixtral 40/0; MMAD Llama 25/4; PMC Pixtral 5/2; PMC Llama 4/15).

Initial kappa with N/NONE normalization only: [.9407744875,.9099099099,.8160214642]. After observing discrepancy, checked validate.py and applied documented M/MULTIPLE equivalence as well: [.9555707450,.9099099099,.8385857033] vs [.956,.910,.839]. This is a post-outcome implementation correction. Joined labels by uid; observed agreement 127/130,38/40,53/60. Expected agreement computed from marginal label distributions. OmniMedVQA likelihood: 242/600 correct, 459/600 predicted A.

Not executed: author validation suite, raw response scorer reconstruction, independent MathVista extraction, broader supplementary tests. Source blob hashes for all R023 inputs were returned during tool execution but are not all transcribed in this preliminary report. This report does not constitute a complete central-scope strict or near success. No changes to the original counted totals.
