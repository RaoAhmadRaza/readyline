// Written by assets/source/reading/highlight.mjs. Don't edit by hand.
import type { CodeSample } from "@/data/codeSamples";

export type Token = [text: string, kind: "" | "key" | "string" | "comment"];

export const tokens: Record<CodeSample["id"], Token[][]> = {
 "sfra": [
  [
   [
    "var",
    "key"
   ],
   [
    " base = ",
    ""
   ],
   [
    "module.superModule",
    "key"
   ],
   [
    ";",
    ""
   ]
  ],
  [],
  [
   [
    "function",
    "key"
   ],
   [
    " fullProduct(product, apiProduct, options) {",
    ""
   ]
  ],
  [
   [
    "    base.call(",
    ""
   ],
   [
    "this",
    "key"
   ],
   [
    ", product, apiProduct, options);",
    ""
   ]
  ],
  [
   [
    "    product.badge = apiProduct.custom.badge;",
    ""
   ]
  ],
  [
   [
    "    ",
    ""
   ],
   [
    "return",
    "key"
   ],
   [
    " product;",
    ""
   ]
  ],
  [
   [
    "}",
    ""
   ]
  ],
  [],
  [
   [
    "module",
    "key"
   ],
   [
    ".",
    ""
   ],
   [
    "exports",
    "key"
   ],
   [
    " = fullProduct;",
    ""
   ]
  ]
 ],
 "isml": [
  [
   [
    "<",
    ""
   ],
   [
    "isdecorate",
    "key"
   ],
   [
    " template=",
    ""
   ],
   [
    "\"common/layout/page\"",
    "string"
   ],
   [
    ">",
    ""
   ]
  ],
  [
   [
    "    <",
    ""
   ],
   [
    "isinclude",
    "key"
   ],
   [
    " template=",
    ""
   ],
   [
    "\"product/components/price\"",
    "string"
   ],
   [
    " />",
    ""
   ]
  ],
  [
   [
    "    <",
    ""
   ],
   [
    "isprint",
    "key"
   ],
   [
    " value=",
    ""
   ],
   [
    "\"${pdict.product.productName}\"",
    "string"
   ],
   [
    " encoding=",
    ""
   ],
   [
    "\"htmlcontent\"",
    "string"
   ],
   [
    " />",
    ""
   ]
  ],
  [
   [
    "</",
    ""
   ],
   [
    "isdecorate",
    "key"
   ],
   [
    ">",
    ""
   ]
  ]
 ],
 "controllers": [
  [
   [
    "server.append",
    "key"
   ],
   [
    "(",
    ""
   ],
   [
    "'Show'",
    "string"
   ],
   [
    ", ",
    ""
   ],
   [
    "function",
    "key"
   ],
   [
    " (req, res, next) {",
    ""
   ]
  ],
  [
   [
    "    ",
    ""
   ],
   [
    "var",
    "key"
   ],
   [
    " viewData = res.getViewData();",
    ""
   ]
  ],
  [
   [
    "    viewData.promo = ",
    ""
   ],
   [
    "'WINTER10'",
    "string"
   ],
   [
    ";",
    ""
   ]
  ],
  [
   [
    "    res.setViewData(viewData);",
    ""
   ]
  ],
  [
   [
    "    next();",
    ""
   ]
  ],
  [
   [
    "});",
    ""
   ]
  ]
 ]
};
