from datetime import date
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from tradingapi.core.db import get_session
from tradingapi.models.stock_basic_info import StockBasicInfo
from tradingapi.models.stock_daily_data import StockDailyData
from tradingapi.models.stock_industry import StockIndustry
from tradingapi.repositories.stock_daily_data import StockDailyRepository
from tradingapi.repositories.stock_industry import StockIndustryRepository
from tradingapi.schemas.response import APIResponse, PaginatedResponse
from tradingapi.schemas.stocks import (
    StockBasicInfoFilter,
    StockBasicInfoSchema,
    StockDailyDataSchema,
    StockIndustrySchema,
    SyncSummarySchema,
)
from tradingapi.services.stock_service import StocksService

router = APIRouter(prefix="/stocks", tags=["stocks"])


# 示例路由
@router.get(f"", response_model=APIResponse[List[StockBasicInfoSchema]])
async def list_stocks(session: AsyncSession = Depends(get_session)):
    service = StocksService(session)
    results = await service.list_all()
    return APIResponse.success(results)


@router.post(f"/filter", response_model=APIResponse[List[StockBasicInfoSchema]])
async def filter_stocks(
    filter: StockBasicInfoFilter,
    session: AsyncSession = Depends(get_session),
):
    service = StocksService(session)
    results = await service.filter_stock(filter)
    return APIResponse.success(results)


@router.get(f"/filter-options", response_model=APIResponse[Dict[str, List[str]]])
async def filter_stocks(
    session: AsyncSession = Depends(get_session),
):
    service = StocksService(session)
    results = await service.get_filter_options()
    return APIResponse.success(results)


@router.get(
    "/paged", response_model=APIResponse[PaginatedResponse[StockBasicInfoSchema]]
)
async def list_stocks_paged(
    page: int = Query(1, ge=1, description="当前页码"),
    pageSize: int = Query(10, ge=1, le=200, description="每页大小"),
    keyword: Optional[str] = Query(None, description="搜索关键字(代码/名称/行业)"),
    session: AsyncSession = Depends(get_session),
):
    service = StocksService(session)
    ret = await service.list_paged(page=page, page_size=pageSize, keyword=keyword)
    return APIResponse.success(ret)


@router.get(
    "/daily", response_model=APIResponse[PaginatedResponse[StockDailyDataSchema]]
)
async def list_stock_daily_paged(
    page: int = Query(1, ge=1, description="当前页码"),
    pageSize: int = Query(10, ge=1, le=200, description="每页大小"),
    keyword: Optional[str] = Query(None, description="搜索关键字(股票代码)"),
    startDate: Optional[date] = Query(None, description="开始日期"),
    endDate: Optional[date] = Query(None, description="结束日期"),
    session: AsyncSession = Depends(get_session),
):
    repo = StockDailyRepository(session=session)
    ret = await repo.list_paged(
        page=page, page_size=pageSize, keyword=keyword, start_date=startDate, end_date=endDate
    )
    return APIResponse.success(ret)


@router.get(
    "/industries", response_model=APIResponse[PaginatedResponse[StockIndustrySchema]]
)
async def list_stock_industry_paged(
    page: int = Query(1, ge=1, description="当前页码"),
    pageSize: int = Query(10, ge=1, le=200, description="每页大小"),
    keyword: Optional[str] = Query(None, description="搜索关键字(行业代码/名称)"),
    session: AsyncSession = Depends(get_session),
):
    repo = StockIndustryRepository(session=session)
    ret = await repo.list_paged(page=page, page_size=pageSize, keyword=keyword)
    return APIResponse.success(ret)


@router.get("/sync-summary", response_model=APIResponse[SyncSummarySchema])
async def get_sync_summary(session: AsyncSession = Depends(get_session)):
    stock_stmt = select(func.count(), func.max(StockBasicInfo.last_update))
    daily_stmt = select(func.count(), func.max(StockDailyData.last_update))
    industry_stmt = select(func.count(), func.max(StockIndustry.last_update))

    stock_result = await session.execute(stock_stmt)
    daily_result = await session.execute(daily_stmt)
    industry_result = await session.execute(industry_stmt)

    stock_total, stock_last = stock_result.one()
    daily_total, daily_last = daily_result.one()
    industry_total, industry_last = industry_result.one()

    summary = SyncSummarySchema(
        stocks={"total": stock_total, "last_update": stock_last},
        daily={"total": daily_total, "last_update": daily_last},
        industries={"total": industry_total, "last_update": industry_last},
    )
    return APIResponse.success(summary)
