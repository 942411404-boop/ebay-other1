import React, { useState } from 'react';
import { Search, Tag, Globe, TrendingUp, DollarSign, BarChart3, Award, Download, Filter, ArrowUpDown } from 'lucide-react';
import { clsx } from 'clsx';
import type { SearchResponse, EbayItem } from '../types';

export function Dashboard() {
  const [keyword, setKeyword] = useState('Turbo');
  const [country, setCountry] = useState('DE');
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const countries = [
    { code: 'US', name: '美国', domain: 'ebay.com' },
    { code: 'UK', name: '英国', domain: 'ebay.co.uk' },
    { code: 'DE', name: '德国', domain: 'ebay.de' },
    { code: 'AU', name: '澳大利亚', domain: 'ebay.com.au' },
    { code: 'IT', name: '意大利', domain: 'ebay.it' },
  ];

  const handleSearch = async () => {
    if (!keyword.trim()) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/search?keyword=${encodeURIComponent(keyword)}&country=${country}`);
      if (!response.ok) {
        throw new Error('网络请求失败');
      }
      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error(err);
      setError('获取数据失败，请检查网络或稍后重试。');
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate summary metrics
  const calculateMetrics = () => {
    if (!data || !data.items.length) return null;

    const items = data.items;
    
    // Currency mapping
    const currencyMap: Record<string, string> = {
      'US': '$',
      'UK': '£',
      'DE': '€',
      'AU': 'AU $',
      'IT': '€'
    };
    const currencySymbol = currencyMap[country] || '$';
    
    // Calculate average price
    let totalPrice = 0;
    let validPriceCount = 0;
    
    items.forEach(item => {
      // Extract the price string
      let priceStr = item.price;
      // Handle ranges like "EUR 174,00 bis EUR 304,00" or "$10.00 to $20.00", take the first part
      priceStr = priceStr.split(/bis|to|-/i)[0];
      
      // Keep only digits, comma, and dot
      let cleanStr = priceStr.replace(/[^\d.,]/g, '');
      
      if (cleanStr) {
        if (country === 'DE' || country === 'IT') {
          // European format: 1.234,56 -> 1234.56
          cleanStr = cleanStr.replace(/\./g, '').replace(',', '.');
        } else {
          // US/UK/AU format: 1,234.56 -> 1234.56
          cleanStr = cleanStr.replace(/,/g, '');
        }
        
        const val = parseFloat(cleanStr);
        if (!isNaN(val)) {
          totalPrice += val;
          validPriceCount++;
        }
      }
    });
    
    const avgPrice = validPriceCount > 0 ? (totalPrice / validPriceCount).toFixed(2) : '0.00';
    
    // Calculate total sales
    let totalSales = 0;
    items.forEach(item => {
      const match = item.sales.match(/[\d,.]+/);
      if (match) {
        let cleanSales = match[0];
        if (country === 'DE' || country === 'IT') {
          cleanSales = cleanSales.replace(/\./g, '');
        } else {
          cleanSales = cleanSales.replace(/,/g, '');
        }
        const val = parseInt(cleanSales, 10);
        if (!isNaN(val)) {
          totalSales += val;
        }
      }
    });

    // Sponsored count
    const sponsoredCount = items.filter(item => item.isSponsored).length;
    const sponsoredRatio = ((sponsoredCount / items.length) * 100).toFixed(1);

    // Heat Level based on total results (eBay scale)
    let heatLevel = '低';
    let heatColor = 'text-green-500';
    let heatBg = 'bg-green-500/10';
    let heatIcon = 'text-green-500';
    
    if (data.totalResults > 1000000) {
      heatLevel = '极高';
      heatColor = 'text-red-500';
      heatBg = 'bg-red-500/10';
      heatIcon = 'text-red-500';
    } else if (data.totalResults > 100000) {
      heatLevel = '高';
      heatColor = 'text-orange-500';
      heatBg = 'bg-orange-500/10';
      heatIcon = 'text-orange-500';
    } else if (data.totalResults > 10000) {
      heatLevel = '中';
      heatColor = 'text-yellow-500';
      heatBg = 'bg-yellow-500/10';
      heatIcon = 'text-yellow-500';
    }

    return {
      avgPrice,
      currencySymbol,
      totalSales,
      sponsoredCount,
      sponsoredRatio,
      heatLevel,
      heatColor,
      heatBg,
      heatIcon
    };
  };

  const metrics = calculateMetrics();

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      {/* Search Form */}
      <div className="bg-[#1e1e2d] rounded-2xl p-6 border border-white/5 shadow-xl">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-1 space-y-2">
            <label className="text-sm font-medium text-gray-400 flex items-center gap-2">
              关键词
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Tag className="h-5 w-5 text-gray-500" />
              </div>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="block w-full pl-11 pr-4 py-3 bg-[#151521] border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#6366f1] focus:border-transparent transition-all"
                placeholder="输入关键词..."
              />
            </div>
          </div>
          
          <div className="w-full md:w-64 space-y-2">
            <label className="text-sm font-medium text-gray-400 flex items-center gap-2">
              国家/地区
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Globe className="h-5 w-5 text-gray-500" />
              </div>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="block w-full pl-11 pr-10 py-3 bg-[#151521] border border-white/10 rounded-xl text-white appearance-none focus:outline-none focus:ring-2 focus:ring-[#6366f1] focus:border-transparent transition-all"
              >
                {countries.map(c => (
                  <option key={c.code} value={c.code}>{c.code} {c.name}</option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                <svg className="h-4 w-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            </div>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleSearch}
              disabled={isLoading}
              className="w-full md:w-auto px-8 py-3 bg-[#6366f1] hover:bg-indigo-600 text-white font-medium rounded-xl shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Search className="w-5 h-5" />
              )}
              {isLoading ? '分析中...' : '开始分析'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-6 py-4 rounded-xl flex items-center gap-3">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          {error}
        </div>
      )}

      {/* Summary Cards */}
      {data && metrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-[#1e1e2d] rounded-2xl p-6 border border-white/5 shadow-lg flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-4">
              <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center", metrics.heatBg, metrics.heatIcon)}>
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-gray-400 font-medium">热度等级</span>
            </div>
            <div>
              <div className={clsx("text-3xl font-bold mb-1", metrics.heatColor)}>{metrics.heatLevel}</div>
              <div className="text-sm text-gray-500">{data.totalResults.toLocaleString()} 总结果数</div>
            </div>
          </div>

          <div className="bg-[#1e1e2d] rounded-2xl p-6 border border-white/5 shadow-lg flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-gray-400 font-medium">平均价格</span>
            </div>
            <div>
              <div className="text-3xl font-bold text-white mb-1">
                {metrics.currencySymbol}{metrics.avgPrice}
              </div>
              <div className="text-sm text-gray-500">{country}</div>
            </div>
          </div>

          <div className="bg-[#1e1e2d] rounded-2xl p-6 border border-white/5 shadow-lg flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                <BarChart3 className="w-5 h-5" />
              </div>
              <span className="text-gray-400 font-medium">总销量</span>
            </div>
            <div>
              <div className="text-3xl font-bold text-white mb-1">{metrics.totalSales.toLocaleString()}</div>
              <div className="text-sm text-gray-500">units</div>
            </div>
          </div>

          <div className="bg-[#1e1e2d] rounded-2xl p-6 border border-white/5 shadow-lg flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500">
                <Award className="w-5 h-5" />
              </div>
              <span className="text-gray-400 font-medium">推广占比</span>
            </div>
            <div>
              <div className="text-3xl font-bold text-white mb-1">{metrics.sponsoredRatio}%</div>
              <div className="text-sm text-gray-500">{metrics.sponsoredCount} / {data.items.length} 推广</div>
            </div>
          </div>
        </div>
      )}

      {/* Results Table */}
      {data && (
        <div className="bg-[#1e1e2d] rounded-2xl border border-white/5 shadow-xl overflow-hidden">
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold text-white">Top 10 商品</h2>
              <span className="px-2.5 py-1 rounded-full bg-white/5 text-xs text-gray-400 font-medium">
                ({data.items.length} 条结果)
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button className="p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-white/5">
                <Filter className="w-4 h-4" />
              </button>
              <div className="flex items-center bg-[#151521] border border-white/10 rounded-lg overflow-hidden">
                <span className="px-3 py-1.5 text-xs text-gray-400 border-r border-white/10">全部</span>
                <button className="px-2 py-1.5 hover:bg-white/5 transition-colors">
                  <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </button>
              </div>
              <button className="p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-white/5">
                <ArrowUpDown className="w-4 h-4" />
              </button>
              <button className="p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-white/5">
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-gray-400 bg-[#151521]/50 border-b border-white/5">
                <tr>
                  <th className="px-6 py-4 font-medium">图片</th>
                  <th className="px-6 py-4 font-medium">排名</th>
                  <th className="px-6 py-4 font-medium">商品标题</th>
                  <th className="px-6 py-4 font-medium">门店名称</th>
                  <th className="px-6 py-4 font-medium">发行地区</th>
                  <th className="px-6 py-4 font-medium">售价</th>
                  <th className="px-6 py-4 font-medium">销量</th>
                  <th className="px-6 py-4 font-medium text-center">推广</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data.items.map((item, index) => (
                  <tr key={item.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="w-12 h-12 rounded-lg bg-[#151521] border border-white/10 overflow-hidden flex items-center justify-center">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-full h-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs font-medium">
                            Img
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="w-8 h-8 rounded-lg bg-yellow-500/10 text-yellow-500 flex items-center justify-center font-bold text-sm">
                        {index + 1}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <a href={item.itemUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-white hover:text-indigo-400 transition-colors line-clamp-2 max-w-md">
                        {item.title}
                      </a>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-indigo-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
                        <span className="truncate max-w-[150px]">{item.storeName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-300">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                        <span className="truncate max-w-[120px]">{item.location || '未知'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-white whitespace-nowrap">
                      {item.price}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-emerald-400">
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>{item.sales !== 'N/A' ? item.sales : '0'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {item.isSponsored ? (
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-orange-500/10 text-orange-500 text-xs font-medium border border-orange-500/20">
                          <Award className="w-3 h-3 mr-1" />
                          是
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-white/5 text-gray-400 text-xs font-medium border border-white/10">
                          否
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
