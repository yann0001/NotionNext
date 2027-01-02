import { prepareGitWorktreeDiagrams } from '@/lib/db/notion/gitWorktreeDiagrams'

// 仅保留公开正文的四个原始块，包含 Mermaid 行尾空格，不包含文件签名。
const originals = [
  {
    id: '23b3459e-7dca-8010-9706-fd7255d6ae2f',
    type: 'code',
    properties: {
      title: [
        [
          'graph LR\n    classDef process fill:#E5F6FF,stroke:#73A6FF,stroke-width:2px;\n    classDef storage fill:#FFF6CC,stroke:#FFBC52,stroke-width:2px;\n    \n    subgraph Remote["远程仓库"]\n        A([Remote]):::storage\n    end\n    \n    subgraph Local["本地仓库"]\n        B[(Repository)]:::storage\n        C[[Index]]:::process\n        D([工作区 main tree]):::process\n    end\n    \n    A ==>|fetch/clone| B\n    B ==>|push| A\n    D -.->|add| C\n    C -.->|commit| B\n    B -.->|checkout| D\n    A ==>|pull| D\n    \n    linkStyle 0,1,5 stroke:#333,stroke-width:2px,fill:none\n    linkStyle 2,3,4 stroke:#999,stroke-width:1.5px,stroke-dasharray:5,5    '
        ]
      ],
      language: [['Mermaid']]
    },
    format: { code_wrap: false },
    parent_id: '23b3459e-7dca-80af-9787-cd71a6bd821c'
  },
  {
    id: '23b3459e-7dca-80f0-b861-d62b90a6cd23',
    type: 'image',
    properties: {
      size: [['157.7 KB']],
      title: [['image.png']],
      source: [['attachment:659b6be9-3d0a-48a0-89f9-872506794f7b:image.png']]
    },
    format: {
      block_width: 709.9759521484375,
      display_source:
        'attachment:659b6be9-3d0a-48a0-89f9-872506794f7b:image.png',
      block_full_width: false,
      block_page_width: true,
      block_aspect_ratio: 0.28530259365994237,
      block_preserve_scale: true
    },
    parent_id: '23b3459e-7dca-80af-9787-cd71a6bd821c',
    file_ids: ['659b6be9-3d0a-48a0-89f9-872506794f7b']
  },
  {
    id: '23b3459e-7dca-8065-bb68-e9af1596c1d9',
    type: 'image',
    properties: {
      size: [['22.9 KB']],
      title: [['image.png']],
      source: [['attachment:12a1587c-7afb-4779-94b8-db50ec618d8e:image.png']]
    },
    format: {
      block_width: 540,
      block_height: 230,
      display_source:
        'attachment:12a1587c-7afb-4779-94b8-db50ec618d8e:image.png',
      block_full_width: false,
      block_page_width: false,
      block_aspect_ratio: 0.42592592592592593,
      block_preserve_scale: true
    },
    parent_id: '23b3459e-7dca-80af-9787-cd71a6bd821c',
    file_ids: ['12a1587c-7afb-4779-94b8-db50ec618d8e']
  },
  {
    id: '23b3459e-7dca-8079-8a7d-d7359d827fa3',
    type: 'code',
    properties: {
      title: [
        [
          'graph LR\n    classDef process fill:#E5F6FF,stroke:#73A6FF,stroke-width:2px;\n    classDef storage fill:#FFF6CC,stroke:#FFBC52,stroke-width:2px;\n    \n    subgraph Remote["远程仓库"]\n        A([Remote]):::storage\n    end\n    \n    subgraph Local["本地仓库"]\n        B[(Repository)]:::storage\n        C[[Index]]:::process\n        D([工作区 main tree]):::process\n        E([worktree 1]):::process\n        F([worktree 2]):::process\n        G([worktree ...]):::process\n    end\n    \n    A ==>|fetch/clone| B\n    B ==>|push| A\n    D -.->|add| C\n    C -.->|commit| B\n    B -.->|checkout| D\n    D <-->|worktree| E\n    D <-->|worktree| F\n    D <-->|worktree| G\n    A ==>|pull| D\n    \n    linkStyle 0,1,8 stroke:#333,stroke-width:2px,fill:none \n    linkStyle 2,3,4 stroke:#999,stroke-width:1.5px,stroke-dasharray:5,5\n    linkStyle 5,6,7 stroke:#666,stroke-width:1.5px,stroke-dasharray:3,3'
        ]
      ],
      language: [['Mermaid']]
    },
    format: { code_wrap: false, code_preview_format: 'split_view' },
    parent_id: '23b3459e-7dca-80af-9787-cd71a6bd821c'
  }
]
const [flow, flowImage, layoutImage, layout] = originals.map(item => item.id)
const id = originals[0].parent_id

function article() {
  const content = [flow, flowImage, 'example', layoutImage, layout]
  const block = {
    [id]: { value: { id, type: 'page', content } },
    example: {
      value: {
        id: 'example',
        type: 'code',
        properties: { title: [['git worktree list']] }
      }
    }
  }
  for (const item of originals)
    block[item.id] = { value: JSON.parse(JSON.stringify(item)) }
  return {
    id,
    blockMap: {
      block,
      signed_urls: { [flowImage]: 'old', [layoutImage]: 'old', other: 'keep' }
    }
  }
}

test('两对相反顺序的图文各保留一张 SVG，其他代码和图片签名不变', () => {
  const post = article()
  prepareGitWorktreeDiagrams(post)
  prepareGitWorktreeDiagrams(post)
  const { block, signed_urls } = post.blockMap
  expect(block[id].value.content).toEqual([flowImage, 'example', layoutImage])
  expect(block.example).toEqual(article().blockMap.block.example)
  expect(block[flow]).toBeUndefined()
  expect(block[layout]).toBeUndefined()
  expect(signed_urls).toEqual({ other: 'keep' })
  for (const [image, name] of [
    [flowImage, 'git-flow'],
    [layoutImage, 'worktree-layout']
  ]) {
    const value = block[image].value
    const path = '/images/git-worktrees/' + name + '.svg'
    expect(value.properties.source).toEqual([[path]])
    expect(value.format).toEqual({
      display_source: path,
      block_page_width: true
    })
    expect(value.file_ids).toBeUndefined()
  }
})

test.each([
  [
    '编辑 Mermaid',
    block => {
      block[flow].value.properties.title[0][0] += '\nA --> E'
    }
  ],
  [
    '添加说明',
    block => {
      block[flow].value.properties.caption = [['补充']]
    }
  ],
  [
    '源头换图',
    block => {
      block[flowImage].value.properties.source = [
        [
          'https://notion-next-xi-rouge.vercel.app/images/git-worktrees/git-flow.svg'
        ]
      ]
    }
  ],
  [
    '移开图片',
    block => {
      block[id].value.content = [
        flow,
        'example',
        flowImage,
        layoutImage,
        layout
      ]
    }
  ],
  [
    '缺少图片',
    block => {
      delete block[flowImage]
    }
  ]
])('%s 时跳过该组，仍处理另一组', (_, change) => {
  const post = article()
  const { block } = post.blockMap
  change(block)
  const before = JSON.parse(JSON.stringify(block))
  prepareGitWorktreeDiagrams(post)
  expect(block[flow]).toEqual(before[flow])
  expect(block[flowImage]).toEqual(before[flowImage])
  expect(block[id].value.content).toContain(flow)
  expect(block[layout]).toBeUndefined()
})

test('其他文章保持原样', () => {
  const post = article()
  post.id = 'other'
  prepareGitWorktreeDiagrams(post)
  expect(post.blockMap).toEqual(article().blockMap)
})
