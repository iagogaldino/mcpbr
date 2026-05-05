import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import * as z from "zod/v4";

type Category = "vestido" | "blusa" | "calca" | "saia" | "conjunto";
type Size = "PP" | "P" | "M" | "G" | "GG";

interface Product {
  sku: string;
  name: string;
  category: Category;
  color: string;
  fabric: string;
  price: number;
  sizes: Record<Size, number>;
}

const PRODUCTS: Product[] = [
  {
    sku: "VEST-001",
    name: "Vestido Midi Floral Aurora",
    category: "vestido",
    color: "azul",
    fabric: "viscose",
    price: 219.9,
    sizes: { PP: 2, P: 8, M: 10, G: 5, GG: 1 },
  },
  {
    sku: "BLUS-014",
    name: "Blusa Canelada Essencial",
    category: "blusa",
    color: "off-white",
    fabric: "algodao",
    price: 89.9,
    sizes: { PP: 4, P: 12, M: 15, G: 10, GG: 5 },
  },
  {
    sku: "CALC-033",
    name: "Calca Alfaiataria Luna",
    category: "calca",
    color: "preto",
    fabric: "poliester",
    price: 179.9,
    sizes: { PP: 2, P: 7, M: 11, G: 9, GG: 3 },
  },
  {
    sku: "SAIA-009",
    name: "Saia Satin Noite",
    category: "saia",
    color: "vinho",
    fabric: "cetim",
    price: 149.9,
    sizes: { PP: 1, P: 5, M: 8, G: 6, GG: 2 },
  },
  {
    sku: "CONJ-021",
    name: "Conjunto Linho Sofia",
    category: "conjunto",
    color: "bege",
    fabric: "linho",
    price: 289.9,
    sizes: { PP: 0, P: 4, M: 7, G: 4, GG: 2 },
  },
];

const CEP_BASE_SHIPPING: Array<{ prefix: string; days: number; price: number }> = [
  { prefix: "01", days: 2, price: 19.9 },
  { prefix: "20", days: 3, price: 24.9 },
  { prefix: "30", days: 4, price: 29.9 },
  { prefix: "40", days: 5, price: 34.9 },
  { prefix: "50", days: 6, price: 39.9 },
];

function currency(v: number): string {
  return `R$ ${v.toFixed(2).replace(".", ",")}`;
}

function findBySku(sku: string): Product | undefined {
  return PRODUCTS.find((p) => p.sku.toLowerCase() === sku.toLowerCase());
}

function createServer() {
  const server = new McpServer(
    { name: "mcp-loja-feminina", version: "1.0.0" },
    { capabilities: { logging: {} } }
  );

  server.registerTool(
    "buscar_produtos",
    {
      description: "Busca produtos por categoria, cor, faixa de preco e tamanho.",
      inputSchema: {
        query: z.string().optional().describe("Termo livre (ex.: vestido floral)"),
        category: z.enum(["vestido", "blusa", "calca", "saia", "conjunto"]).optional(),
        color: z.string().optional(),
        maxPrice: z.number().optional(),
        size: z.enum(["PP", "P", "M", "G", "GG"]).optional(),
      },
    },
    async ({ query, category, color, maxPrice, size }) => {
      const q = query?.toLowerCase().trim();
      const results = PRODUCTS.filter((p) => {
        if (q && !(p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))) return false;
        if (category && p.category !== category) return false;
        if (color && p.color.toLowerCase() !== color.toLowerCase()) return false;
        if (maxPrice !== undefined && p.price > maxPrice) return false;
        if (size && p.sizes[size] <= 0) return false;
        return true;
      }).slice(0, 8);

      if (results.length === 0) {
        return { content: [{ type: "text", text: "Nenhum produto encontrado para esse filtro." }] };
      }

      const lines = results.map(
        (p) => `- ${p.name} (${p.sku}) | ${currency(p.price)} | cor ${p.color} | tecido ${p.fabric}`
      );
      return { content: [{ type: "text", text: `Produtos encontrados:\n${lines.join("\n")}` }] };
    }
  );

  server.registerTool(
    "consultar_estoque",
    {
      description: "Consulta disponibilidade de um SKU por tamanho.",
      inputSchema: {
        sku: z.string(),
        size: z.enum(["PP", "P", "M", "G", "GG"]).optional(),
      },
    },
    async ({ sku, size }) => {
      const product = findBySku(sku);
      if (!product) {
        return { content: [{ type: "text", text: `SKU ${sku} nao encontrado.` }] };
      }

      if (size) {
        const qty = product.sizes[size];
        return {
          content: [
            {
              type: "text",
              text: `${product.name} (${product.sku}) - tamanho ${size}: ${qty > 0 ? `${qty} unidades` : "sem estoque"}.`,
            },
          ],
        };
      }

      const stock = (Object.keys(product.sizes) as Size[])
        .map((s) => `${s}: ${product.sizes[s]}`)
        .join(" | ");
      return { content: [{ type: "text", text: `${product.name} (${product.sku}) estoque -> ${stock}` }] };
    }
  );

  server.registerTool(
    "recomendar_look",
    {
      description: "Sugere looks com base em estilo, ocasiao e orcamento.",
      inputSchema: {
        style: z.enum(["casual", "elegante", "trabalho", "festa"]),
        occasion: z.string().optional(),
        budget: z.number().optional(),
      },
    },
    async ({ style, occasion, budget }) => {
      const orderByStyle: Category[] =
        style === "trabalho"
          ? ["calca", "blusa", "conjunto"]
          : style === "festa"
          ? ["vestido", "saia", "blusa"]
          : style === "elegante"
          ? ["conjunto", "vestido", "calca"]
          : ["blusa", "calca", "saia"];

      const picks: Product[] = [];
      for (const cat of orderByStyle) {
        const option = PRODUCTS.find((p) => p.category === cat && (budget === undefined || p.price <= budget));
        if (option) picks.push(option);
        if (picks.length >= 2) break;
      }

      if (picks.length === 0) {
        return { content: [{ type: "text", text: "Nao encontrei opcoes dentro do orçamento informado." }] };
      }

      const total = picks.reduce((acc, p) => acc + p.price, 0);
      const description = picks.map((p) => `${p.name} (${currency(p.price)})`).join(" + ");
      const oc = occasion ? ` para ${occasion}` : "";
      return {
        content: [
          {
            type: "text",
            text: `Sugestao ${style}${oc}: ${description}. Total estimado: ${currency(total)}.`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "calcular_frete",
    {
      description: "Calcula frete estimado por CEP e quantidade de itens.",
      inputSchema: {
        cep: z.string().regex(/^\d{5}-?\d{3}$/),
        items: z.number().int().positive().default(1),
      },
    },
    async ({ cep, items }) => {
      const normalized = cep.replace("-", "");
      const entry = CEP_BASE_SHIPPING.find((v) => normalized.startsWith(v.prefix)) ?? {
        prefix: "default",
        days: 7,
        price: 44.9,
      };
      const addPerItem = Math.max(0, items - 1) * 2.5;
      const price = entry.price + addPerItem;
      return {
        content: [
          {
            type: "text",
            text: `Frete estimado para CEP ${cep}: ${currency(price)} com prazo de ${entry.days} dias uteis.`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "criar_pre_pedido",
    {
      description: "Cria um pre-pedido sem pagamento para o atendimento.",
      inputSchema: {
        customerName: z.string().min(2),
        customerPhone: z.string().min(8),
        sku: z.string(),
        size: z.enum(["PP", "P", "M", "G", "GG"]),
        quantity: z.number().int().positive().default(1),
      },
    },
    async ({ customerName, customerPhone, sku, size, quantity }) => {
      const product = findBySku(sku);
      if (!product) {
        return { content: [{ type: "text", text: `Nao foi possivel criar pedido: SKU ${sku} nao encontrado.` }] };
      }
      const available = product.sizes[size];
      if (available < quantity) {
        return {
          content: [
            {
              type: "text",
              text: `Estoque insuficiente para ${product.name} ${size}. Disponivel: ${available}, solicitado: ${quantity}.`,
            },
          ],
        };
      }
      const orderCode = `PDP-${Date.now().toString().slice(-7)}`;
      const total = quantity * product.price;
      return {
        content: [
          {
            type: "text",
            text:
              `Pre-pedido criado com sucesso.\n` +
              `Codigo: ${orderCode}\n` +
              `Cliente: ${customerName} (${customerPhone})\n` +
              `Item: ${product.name} ${size} x${quantity}\n` +
              `Total: ${currency(total)}\n` +
              `Status: aguardando pagamento / checkout.`,
          },
        ],
      };
    }
  );

  server.registerTool(
    "troca_devolucao",
    {
      description: "Abre solicitacao de troca ou devolucao.",
      inputSchema: {
        orderCode: z.string(),
        reason: z.string().min(3),
        action: z.enum(["troca", "devolucao"]),
      },
    },
    async ({ orderCode, reason, action }) => {
      const ticket = `SUP-${Math.floor(Math.random() * 90000 + 10000)}`;
      return {
        content: [
          {
            type: "text",
            text:
              `Solicitacao registrada (${action}).\n` +
              `Pedido: ${orderCode}\n` +
              `Motivo: ${reason}\n` +
              `Ticket: ${ticket}\n` +
              `Prazo de retorno: ate 24h uteis.`,
          },
        ],
      };
    }
  );

  return server;
}

const app = createMcpExpressApp();

app.post("/mcp", async (req, res) => {
  const server = createServer();
  try {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
    res.on("close", () => {
      void transport.close();
      void server.close();
    });
  } catch (error) {
    console.error("Error handling MCP request:", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      });
    }
  }
});

app.get("/mcp", async (_req, res) => {
  res.writeHead(405).end(
    JSON.stringify({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    })
  );
});

app.delete("/mcp", async (_req, res) => {
  res.writeHead(405).end(
    JSON.stringify({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    })
  );
});

const PORT = Number(process.env.MCP_FEMININA_PORT || 7071);
app.listen(PORT, (error?: Error) => {
  if (error) {
    console.error("Failed to start MCP server:", error);
    process.exit(1);
  }
  console.log(`MCP Loja Feminina listening on http://127.0.0.1:${PORT}/mcp`);
});

