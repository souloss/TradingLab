import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PaginatedTable, type Column } from "@/components/PaginatedTable";
import { Input } from "@/components/ui/input";
import LoadingOverlay from "@/components/LoadingOverlay";
import { apiRequest } from "@/lib/queryClient";
import {
  PaginatedResult,
  StockBasicInfoItem,
  StockDailyDataItem,
  StockIndustryItem,
  SyncSummary,
} from "@/types";

type TabKey = "basic" | "daily" | "industry";

const defaultPageSize = 10;

function formatDate(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString();
}

function formatDateTime(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

function buildQuery(params: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === "") return;
    searchParams.set(key, String(value));
  });
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

async function fetchSyncSummary(): Promise<SyncSummary> {
  return apiRequest<SyncSummary>("GET", "/api/v1/stocks/sync-summary");
}

async function fetchStockBasics(params: {
  page: number;
  pageSize: number;
  keyword: string;
}): Promise<PaginatedResult<StockBasicInfoItem>> {
  const query = buildQuery({
    page: params.page,
    pageSize: params.pageSize,
    keyword: params.keyword,
  });
  return apiRequest<PaginatedResult<StockBasicInfoItem>>(
    "GET",
    `/api/v1/stocks/paged${query}`,
  );
}

async function fetchStockDaily(params: {
  page: number;
  pageSize: number;
  keyword: string;
  startDate?: string;
  endDate?: string;
}): Promise<PaginatedResult<StockDailyDataItem>> {
  const query = buildQuery({
    page: params.page,
    pageSize: params.pageSize,
    keyword: params.keyword,
    startDate: params.startDate,
    endDate: params.endDate,
  });
  return apiRequest<PaginatedResult<StockDailyDataItem>>(
    "GET",
    `/api/v1/stocks/daily${query}`,
  );
}

async function fetchIndustries(params: {
  page: number;
  pageSize: number;
  keyword: string;
}): Promise<PaginatedResult<StockIndustryItem>> {
  const query = buildQuery({
    page: params.page,
    pageSize: params.pageSize,
    keyword: params.keyword,
  });
  return apiRequest<PaginatedResult<StockIndustryItem>>(
    "GET",
    `/api/v1/stocks/industries${query}`,
  );
}

export default function SyncDataPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("basic");

  const [basicQuery, setBasicQuery] = useState({
    page: 1,
    pageSize: defaultPageSize,
    keyword: "",
  });
  const [dailyQuery, setDailyQuery] = useState({
    page: 1,
    pageSize: defaultPageSize,
    keyword: "",
    startDate: "",
    endDate: "",
  });
  const [industryQuery, setIndustryQuery] = useState({
    page: 1,
    pageSize: defaultPageSize,
    keyword: "",
  });

  const summaryQuery = useQuery({
    queryKey: ["sync-summary"],
    queryFn: fetchSyncSummary,
  });

  const basicQueryResult = useQuery({
    queryKey: ["sync-basic", basicQuery],
    queryFn: () => fetchStockBasics(basicQuery),
    enabled: activeTab === "basic",
  });

  const dailyQueryResult = useQuery({
    queryKey: ["sync-daily", dailyQuery],
    queryFn: () => fetchStockDaily(dailyQuery),
    enabled: activeTab === "daily",
  });

  const industryQueryResult = useQuery({
    queryKey: ["sync-industry", industryQuery],
    queryFn: () => fetchIndustries(industryQuery),
    enabled: activeTab === "industry",
  });

  const isLoading =
    summaryQuery.isFetching ||
    basicQueryResult.isFetching ||
    dailyQueryResult.isFetching ||
    industryQueryResult.isFetching;

  const basicColumns: Column<StockBasicInfoItem>[] = useMemo(
    () => [
      { id: "symbol", header: "代码", accessor: "symbol", sortable: true },
      { id: "name", header: "名称", accessor: "name", sortable: true },
      { id: "exchange", header: "交易所", accessor: "exchange" },
      { id: "section", header: "板块", accessor: "section" },
      { id: "industry", header: "行业", accessor: "industry" },
      {
        id: "listingDate",
        header: "上市时间",
        cell: (row) => formatDate(row.listingDate),
      },
      {
        id: "lastUpdate",
        header: "更新时间",
        cell: (row) => formatDateTime(row.lastUpdate),
      },
    ],
    [],
  );

  const dailyColumns: Column<StockDailyDataItem>[] = useMemo(
    () => [
      { id: "symbol", header: "代码", accessor: "symbol", sortable: true },
      {
        id: "tradeDate",
        header: "交易日",
        cell: (row) => formatDate(row.tradeDate),
        sortable: true,
      },
      { id: "openPrice", header: "开盘", accessor: "openPrice" },
      { id: "closePrice", header: "收盘", accessor: "closePrice" },
      { id: "highPrice", header: "最高", accessor: "highPrice" },
      { id: "lowPrice", header: "最低", accessor: "lowPrice" },
      { id: "volume", header: "成交量", accessor: "volume" },
      { id: "turnover", header: "成交额", accessor: "turnover" },
      { id: "changeRate", header: "涨跌幅", accessor: "changeRate" },
    ],
    [],
  );

  const industryColumns: Column<StockIndustryItem>[] = useMemo(
    () => [
      { id: "industryCode", header: "行业代码", accessor: "industryCode" },
      { id: "name", header: "行业名称", accessor: "name", sortable: true },
      { id: "level", header: "级别", accessor: "level" },
      { id: "parentCode", header: "上级行业", accessor: "parentCode" },
      { id: "componentCount", header: "成份数", accessor: "componentCount" },
      { id: "peRatio", header: "市盈率", accessor: "peRatio" },
      { id: "pbRatio", header: "市净率", accessor: "pbRatio" },
      {
        id: "lastUpdate",
        header: "更新时间",
        cell: (row) => formatDateTime(row.lastUpdate),
      },
    ],
    [],
  );

  const summary = summaryQuery.data;

  return (
    <div className="container mx-auto py-10 space-y-6">
      <LoadingOverlay isVisible={isLoading} />
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">数据同步状态</h1>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">股票基本信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-semibold">
              {summary?.stocks.total ?? 0}
            </div>
            <div className="text-sm text-muted-foreground">
              最近更新：{formatDateTime(summary?.stocks.lastUpdate)}
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">日线数据</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-semibold">
              {summary?.daily.total ?? 0}
            </div>
            <div className="text-sm text-muted-foreground">
              最近更新：{formatDateTime(summary?.daily.lastUpdate)}
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">行业信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-semibold">
              {summary?.industries.total ?? 0}
            </div>
            <div className="text-sm text-muted-foreground">
              最近更新：{formatDateTime(summary?.industries.lastUpdate)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabKey)}>
        <TabsList>
          <TabsTrigger value="basic">股票基本信息</TabsTrigger>
          <TabsTrigger value="daily">日线信息</TabsTrigger>
          <TabsTrigger value="industry">行业信息</TabsTrigger>
        </TabsList>

        <TabsContent value="basic">
          <Card className="shadow-lg border rounded-2xl">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">股票基本信息</CardTitle>
            </CardHeader>
            <CardContent>
              <PaginatedTable<StockBasicInfoItem>
                mode="server"
                columns={basicColumns}
                data={basicQueryResult.data?.items ?? []}
                page={basicQuery.page}
                pageSize={basicQuery.pageSize}
                totalItems={basicQueryResult.data?.total ?? 0}
                onPageChange={(page) =>
                  setBasicQuery((prev) => ({ ...prev, page }))
                }
                onPageSizeChange={(pageSize) =>
                  setBasicQuery((prev) => ({ ...prev, page: 1, pageSize }))
                }
                filterText={basicQuery.keyword}
                onFilterTextChange={(keyword) =>
                  setBasicQuery((prev) => ({ ...prev, page: 1, keyword }))
                }
                rowKey={(row) => row.symbol}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="daily">
          <Card className="shadow-lg border rounded-2xl">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">日线信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <Input
                  type="date"
                  value={dailyQuery.startDate}
                  onChange={(e) =>
                    setDailyQuery((prev) => ({
                      ...prev,
                      page: 1,
                      startDate: e.target.value,
                    }))
                  }
                  className="w-48"
                />
                <Input
                  type="date"
                  value={dailyQuery.endDate}
                  onChange={(e) =>
                    setDailyQuery((prev) => ({
                      ...prev,
                      page: 1,
                      endDate: e.target.value,
                    }))
                  }
                  className="w-48"
                />
              </div>
              <PaginatedTable<StockDailyDataItem>
                mode="server"
                columns={dailyColumns}
                data={dailyQueryResult.data?.items ?? []}
                page={dailyQuery.page}
                pageSize={dailyQuery.pageSize}
                totalItems={dailyQueryResult.data?.total ?? 0}
                onPageChange={(page) =>
                  setDailyQuery((prev) => ({ ...prev, page }))
                }
                onPageSizeChange={(pageSize) =>
                  setDailyQuery((prev) => ({ ...prev, page: 1, pageSize }))
                }
                filterText={dailyQuery.keyword}
                onFilterTextChange={(keyword) =>
                  setDailyQuery((prev) => ({ ...prev, page: 1, keyword }))
                }
                rowKey={(row) => `${row.symbol}-${row.tradeDate}-${row.id ?? ""}`}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="industry">
          <Card className="shadow-lg border rounded-2xl">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">行业信息</CardTitle>
            </CardHeader>
            <CardContent>
              <PaginatedTable<StockIndustryItem>
                mode="server"
                columns={industryColumns}
                data={industryQueryResult.data?.items ?? []}
                page={industryQuery.page}
                pageSize={industryQuery.pageSize}
                totalItems={industryQueryResult.data?.total ?? 0}
                onPageChange={(page) =>
                  setIndustryQuery((prev) => ({ ...prev, page }))
                }
                onPageSizeChange={(pageSize) =>
                  setIndustryQuery((prev) => ({ ...prev, page: 1, pageSize }))
                }
                filterText={industryQuery.keyword}
                onFilterTextChange={(keyword) =>
                  setIndustryQuery((prev) => ({ ...prev, page: 1, keyword }))
                }
                rowKey={(row) => row.industryCode}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
