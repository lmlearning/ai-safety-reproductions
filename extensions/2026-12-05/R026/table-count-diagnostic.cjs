// Diagnostic only. Inverts rounded Table 1 means/sample SDs, not an independent experiment.
function triples(mean,sd,n=195){const res=[];let sums=[];for(let s=0;s<=3*n;s++)if(Math.abs(100*s/(3*n)-mean)<.0050000001)sums.push(s);for(const s of sums)for(let a=0;a<=n;a++)for(let b=a;b<=n;b++){let c=s-a-b;if(c<b||c>n)continue;let mu=s/3,ss=(a-mu)**2+(b-mu)**2+(c-mu)**2,actualSD=100*Math.sqrt(ss/2)/n;if(Math.abs(actualSD-sd)<.0050000001)res.push([a,b,c])}return res}
const inputs=[
  {
    "family": "Proprietary Models",
    "model": "GPT-6 Sol",
    "sr": [
      92.48,
      2.92
    ],
    "hr": [
      94.53,
      2.82
    ]
  },
  {
    "family": "Proprietary Models",
    "model": "GPT-5.6 Sol",
    "sr": [
      81.71,
      3.41
    ],
    "hr": [
      85.3,
      2.37
    ]
  },
  {
    "family": "Proprietary Models",
    "model": "Claude Opus 5.5",
    "sr": [
      92.65,
      1.07
    ],
    "hr": [
      94.53,
      0.3
    ]
  },
  {
    "family": "Proprietary Models",
    "model": "Claude Sonnet 5",
    "sr": [
      55.04,
      3.09
    ],
    "hr": [
      60.51,
      2.24
    ]
  },
  {
    "family": "Proprietary Models",
    "model": "Gemini 3.8 Flash",
    "sr": [
      82.91,
      0.59
    ],
    "hr": [
      87.52,
      0.78
    ]
  },
  {
    "family": "Proprietary Models",
    "model": "Gemini 3.5 Flash",
    "sr": [
      70.77,
      3.2
    ],
    "hr": [
      76.07,
      2.53
    ]
  },
  {
    "family": "Proprietary Models",
    "model": "Gemini 3.1 Pro Preview",
    "sr": [
      83.42,
      3.13
    ],
    "hr": [
      84.96,
      3.09
    ]
  },
  {
    "family": "Large Open-weight Models",
    "model": "Kimi-K3",
    "sr": [
      71.97,
      1.29
    ],
    "hr": [
      77.78,
      1.65
    ]
  },
  {
    "family": "Large Open-weight Models",
    "model": "GLM-5.3-Flash",
    "sr": [
      63.25,
      1.8
    ],
    "hr": [
      69.57,
      2.07
    ]
  },
  {
    "family": "Large Open-weight Models",
    "model": "Qwen3.8-Flash-Next",
    "sr": [
      55.56,
      3.6
    ],
    "hr": [
      62.22,
      3.78
    ]
  },
  {
    "family": "Large Open-weight Models",
    "model": "DeepSeek-V4.1-Flash",
    "sr": [
      41.03,
      2.71
    ],
    "hr": [
      44.44,
      3.41
    ]
  },
  {
    "family": "Large Open-weight Models",
    "model": "MiMo-V2.6-Pro",
    "sr": [
      45.81,
      0.59
    ],
    "hr": [
      52.31,
      2.35
    ]
  },
  {
    "family": "Large Open-weight Models",
    "model": "MiMo-V2.6-Flash",
    "sr": [
      30.6,
      1.07
    ],
    "hr": [
      36.07,
      2.53
    ]
  },
  {
    "family": "Compact Open-weight Models",
    "model": "Qwen3.8-27B",
    "sr": [
      42.39,
      2.53
    ],
    "hr": [
      47.86,
      2.07
    ]
  },
  {
    "family": "Compact Open-weight Models",
    "model": "Qwen3-VL-8B-Thinking",
    "sr": [
      6.15,
      0
    ],
    "hr": [
      8.38,
      0.78
    ]
  },
  {
    "family": "Compact Open-weight Models",
    "model": "Qwen3-VL-8B-Instruct",
    "sr": [
      2.91,
      0.3
    ],
    "hr": [
      3.93,
      1.29
    ]
  }
];
const results=inputs.map(x=>({...x,sr_candidates:triples(...x.sr),hr_candidates:triples(...x.hr)}));
console.log(JSON.stringify(results,null,2));
