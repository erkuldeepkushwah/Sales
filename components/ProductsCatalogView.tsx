'use client';

import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  HardDrive,
  Package,
  Search,
  ShoppingCart,
  Store,
  Tag,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CP_PLUS_PRODUCTS,
  PRODUCT_CATEGORY_CHIPS,
  type CatalogProduct,
  type ProductCategoryFilter,
  formatShortINR,
} from '@/lib/products-catalog';

interface ProductsCatalogViewProps {
  onAddToOrder?: (product: CatalogProduct) => void;
}

export default function ProductsCatalogView({
  onAddToOrder,
}: ProductsCatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategoryFilter>('All');
  const [activeProduct, setActiveProduct] = useState<CatalogProduct | null>(
    null
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CP_PLUS_PRODUCTS.filter((product) => {
      if (
        selectedCategory !== 'All' &&
        product.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.shortName.toLowerCase().includes(q) ||
        product.modelCode.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.merchant.toLowerCase().includes(q) ||
        product.cameraConfiguration.toLowerCase().includes(q) ||
        product.storageAndCable.toLowerCase().includes(q) ||
        product.rawFeatures.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden bg-gradient-to-b from-[#DCEBFF] via-[#F4F8FF] to-[#F6F9FE]">
      <div className="flex-1 overflow-y-auto fs-scroll pb-28">
        {/* Header block matching reference mockup */}
        <div className="px-4 pt-5 pb-3">
          <h2 className="text-[30px] font-extrabold text-[#0A1F4A] tracking-[-0.025em] leading-[1.08]">
            Products
          </h2>
          <p className="mt-1 text-[14.5px] font-medium text-[#4A6085]">
            Browse products &amp; prices
          </p>

          {/* Rounded search input */}
          <div className="mt-4 relative">
            <Search className="w-5 h-5 text-[#5D759C] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products"
              aria-label="Search products"
              className="w-full h-[46px] pl-11 pr-10 rounded-full bg-white border border-[#C7DCF7] text-[15px] text-[#0A1F4A] placeholder:text-[#6B80A3] shadow-[0_2px_10px_-3px_rgba(11,110,243,0.10)] focus:outline-none focus:border-[#0B6EF3] focus:ring-2 focus:ring-[#0B6EF3]/15 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#5D759C] hover:bg-[#EAF2FF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category filter pills */}
          <div className="mt-3.5 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {PRODUCT_CATEGORY_CHIPS.map((chip) => {
              const active = selectedCategory === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setSelectedCategory(chip.id)}
                  className={`px-4 py-2 rounded-full text-[13.5px] font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer active:scale-[0.98] ${
                    active
                      ? 'bg-[#0B6EF3] text-white border border-[#0B6EF3] shadow-[0_4px_12px_-3px_rgba(11,110,243,0.5)]'
                      : 'bg-white text-[#0A2E6E] border border-[#C7DCF7] hover:bg-[#EEF5FF]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Cards List */}
        <div className="px-4 pt-1.5 space-y-3">
          {filteredProducts.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-white border border-[#DDE8F6] p-8 text-center fs-card-shadow">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center mx-auto">
                <Package className="w-6 h-6" />
              </div>
              <p className="mt-3 text-[15px] font-bold text-[#0A2E6E]">
                No matching products
              </p>
              <p className="mt-1 text-[13px] text-[#5B7093]">
                Try a different keyword or select &ldquo;All&rdquo; categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="mt-4 px-4 py-2 rounded-full bg-[#0B6EF3] text-white text-[13px] font-bold cursor-pointer hover:bg-[#0758D4]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            filteredProducts.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => setActiveProduct(product)}
                className="w-full p-2.5 pr-3.5 rounded-[20px] bg-white border border-[#E2ECFA] fs-card-shadow flex items-center gap-3.5 text-left transition-all hover:border-[#BDD6FA] hover:shadow-[0_6px_18px_-6px_rgba(10,46,110,0.14)] active:scale-[0.99] cursor-pointer group"
              >
                {/* Product studio photo */}
                <div className="w-[104px] h-[82px] rounded-[14px] overflow-hidden bg-[#EEF3FA] shrink-0 border border-[#E8EFF8]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.image}
                    alt={product.shortName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>

                {/* Product info */}
                <div className="min-w-0 flex-1 py-0.5">
                  <p className="text-[15.5px] font-extrabold text-[#0A1F4A] leading-snug line-clamp-2">
                    {product.shortName}
                  </p>
                  <p className="mt-1 text-[18px] font-extrabold text-[#0B6EF3] tabular-nums leading-none">
                    {formatShortINR(product.price)}
                    {product.priceRangeNote && (
                      <span className="ml-1.5 text-[11px] font-semibold text-[#5D759C]">
                        onwards
                      </span>
                    )}
                  </p>
                  <div className="mt-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#4F6487] min-w-0">
                    <Camera className="w-3.5 h-3.5 text-[#0B6EF3] shrink-0" />
                    <span className="truncate">
                      {product.cameraConfiguration}
                    </span>
                  </div>
                </div>

                {/* Right chevron */}
                <ChevronRight className="w-5 h-5 text-[#0B6EF3] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))
          )}
        </div>

        {/* Subtle catalog footnote */}
        <p className="mt-5 px-5 text-center text-[11.5px] font-medium text-[#6B80A3]">
          CP PLUS CCTV Catalog · {CP_PLUS_PRODUCTS.length} items · Prices in INR
        </p>
      </div>

      {/* Product Detail Bottom Sheet / Modal */}
      <AnimatePresence>
        {activeProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setActiveProduct(null)}
            className="absolute inset-0 z-40 bg-[#0A1F4A]/45 backdrop-blur-[1px] flex items-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[88%] bg-white rounded-t-[28px] shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Drag handle */}
              <div className="pt-2.5 pb-1 flex items-center justify-center shrink-0">
                <div className="w-11 h-1.5 rounded-full bg-[#D0DCF0]" />
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto fs-scroll px-4 pb-5">
                {/* Large image */}
                <div className="relative mt-2 w-full aspect-[16/10] rounded-2xl overflow-hidden bg-[#EEF3FA] border border-[#E2ECFA]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeProduct.image}
                    alt={activeProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setActiveProduct(null)}
                    aria-label="Close product details"
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-[#0A1F4A] shadow-md flex items-center justify-center hover:bg-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#0A1F4A]/85 text-white text-[11.5px] font-bold">
                    {activeProduct.category}
                  </div>
                </div>

                {/* Title & price */}
                <div className="mt-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[17px] font-extrabold text-[#0A1F4A] leading-snug">
                      {activeProduct.name}
                    </h3>
                  </div>

                  <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
                    <span className="text-[26px] font-extrabold text-[#0B6EF3] tabular-nums">
                      {activeProduct.priceFormatted}
                    </span>
                    {activeProduct.priceRangeNote && (
                      <span className="text-[12.5px] font-semibold text-[#5B7093]">
                        Range: {activeProduct.priceRangeNote}
                      </span>
                    )}
                  </div>
                </div>

                {/* Spec rows */}
                <div className="mt-4 rounded-2xl bg-[#F5F9FF] border border-[#E0EBF8] divide-y divide-[#E4EEF9]">
                  <div className="px-3.5 py-2.5 flex items-start gap-3">
                    <Tag className="w-4 h-4 text-[#0B6EF3] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#5D759C]">
                        Model
                      </p>
                      <p className="text-[13.5px] font-bold text-[#0A1F4A]">
                        {activeProduct.modelCode}
                      </p>
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-start gap-3">
                    <Store className="w-4 h-4 text-[#0B6EF3] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#5D759C]">
                        Merchant / Source
                      </p>
                      <p className="text-[13.5px] font-bold text-[#0A1F4A]">
                        {activeProduct.merchant}
                      </p>
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-start gap-3">
                    <Camera className="w-4 h-4 text-[#0B6EF3] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#5D759C]">
                        Camera Configuration
                      </p>
                      <p className="text-[13.5px] font-bold text-[#0A1F4A]">
                        {activeProduct.cameraConfiguration}
                      </p>
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-start gap-3">
                    <HardDrive className="w-4 h-4 text-[#0B6EF3] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#5D759C]">
                        Storage &amp; Cable
                      </p>
                      <p className="text-[13.5px] font-bold text-[#0A1F4A]">
                        {activeProduct.storageAndCable}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Key features */}
                <div className="mt-4">
                  <p className="text-[13px] font-extrabold text-[#0A1F4A] mb-2">
                    Key Features
                  </p>
                  <div className="space-y-2">
                    {activeProduct.keyFeatures.map((feature) => (
                      <div
                        key={feature}
                        className="flex items-start gap-2.5 text-[13.5px] text-[#28426F] leading-snug"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#0B6EF3] mt-0.5 shrink-0" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sticky footer actions */}
              <div className="px-4 py-3 pb-safe bg-white border-t border-[#E6EEF9] flex items-center gap-2.5 shrink-0">
                <a
                  href={activeProduct.referenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-12 rounded-2xl border border-[#C7DCF7] bg-[#F5F9FF] hover:bg-[#EAF2FF] text-[#0A2E6E] font-bold text-[13.5px] flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-[#0B6EF3]" />
                  <span>View Source</span>
                </a>
                {onAddToOrder && (
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = activeProduct;
                      setActiveProduct(null);
                      onAddToOrder(chosen);
                    }}
                    className="flex-[1.3] h-12 rounded-2xl bg-[#0B6EF3] hover:bg-[#0758D4] text-white font-bold text-[13.5px] flex items-center justify-center gap-2 shadow-[0_6px_16px_-4px_rgba(11,110,243,0.48)] active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Add to Order</span>
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
