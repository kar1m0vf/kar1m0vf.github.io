import { useLocale, type Locale } from '../i18n';
import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import './PriceHistoryChart.css';

interface PriceHistoryChartProps {
  currentPrice: number;
  targetPrice: number;
  previousPrice: number;
  min: number;
  max: number;
}

const numberFormats = { en: new Intl.NumberFormat('en-US'), ru: new Intl.NumberFormat('ru-RU') };
export function formatLira(value: number, locale: Locale): string {
  const amount = numberFormats[locale].format(value);
  return locale === 'ru' ? `${amount}\u00a0₺` : `₺${amount}`;
}
const plot = { left: 12, right: 308, top: 10, bottom: 94 };

export function PriceHistoryChart({ currentPrice, targetPrice, previousPrice, min, max }: PriceHistoryChartProps) {
  const { locale, t } = useLocale();
  const formatPrice = (value: number) => formatLira(value, locale);
  const chartId = `price-history-${useId()}`;
  const reduceMotion = useReducedMotion();
  const prices = [1250, 1210, 1260, 1170, 1190, previousPrice, currentPrice];
  const low = Math.min(min, targetPrice, ...prices);
  const high = Math.max(max, targetPrice, ...prices);
  const span = Math.max(high - low, 1);
  const priceY = (price: number) => plot.bottom - (price - low) / span * (plot.bottom - plot.top);
  const pricePath = prices.map((price, index) => {
    const x = plot.left + index / (prices.length - 1) * (plot.right - plot.left);
    return `${index ? 'L' : 'M'}${x.toFixed(2)},${priceY(price).toFixed(2)}`;
  }).join(' ');
  const areaPath = `${pricePath} L${plot.right},${plot.bottom} L${plot.left},${plot.bottom} Z`;
  const targetPath = `M${plot.left},${priceY(targetPrice).toFixed(2)} H${plot.right}`;
  const endpoint = `${plot.right},${priceY(currentPrice).toFixed(2)}`;
  const endpointPath = `M${endpoint} L${endpoint}`;
  const transition = { duration: reduceMotion ? 0 : .23, ease: 'easeOut' as const };

  return (
    <figure className="price-history-chart">
      <figcaption className="price-history-chart__heading">
        <strong>{t('Price history', 'История цены')}</strong>
        <span>{t('Illustrative · ₺', 'Пример · ₺')}</span>
      </figcaption>
      <div className="price-history-chart__legend" aria-hidden="true">
        <span><i className="price-history-chart__price-key" /> {t('Price', 'Цена')}</span>
        <span><i className="price-history-chart__target-key" />{t('Your target', 'Ваша цель')} <strong>{formatPrice(targetPrice)}</strong></span>
      </div>
      <svg className="price-history-chart__plot" role="img" viewBox="0 0 320 104" preserveAspectRatio="none"
        aria-labelledby={`${chartId}-title`} aria-describedby={`${chartId}-description`}>
        <title id={`${chartId}-title`}>{t('Illustrative price history', 'Пример изменения цены')}</title>
        <desc id={`${chartId}-description`}>
          {t(
            `Seven example price checks in Turkish lira (₺). The solid line shows price, ending at ${formatPrice(currentPrice)}. The dashed line shows your target of ${formatPrice(targetPrice)}.`,
            `Семь условных проверок цены в турецких лирах (₺). Сплошная линия показывает цену, последнее значение — ${formatPrice(currentPrice)}. Пунктир отмечает вашу цель: ${formatPrice(targetPrice)}.`,
          )}
        </desc>
        <defs>
          <linearGradient id={`${chartId}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop className="price-history-chart__fill-start" offset="0%" />
            <stop className="price-history-chart__fill-end" offset="100%" />
          </linearGradient>
        </defs>
        <path className="price-history-chart__grid" d={`M${plot.left},${plot.top}H${plot.right} M${plot.left},52H${plot.right} M${plot.left},${plot.bottom}H${plot.right}`} vectorEffect="non-scaling-stroke" />
        <motion.path className="price-history-chart__area" initial={false} animate={{ d: areaPath }}
          fill={`url(#${chartId}-fill)`} transition={transition} />
        <motion.path className="price-history-chart__target" initial={false} animate={{ d: targetPath }}
          transition={transition} vectorEffect="non-scaling-stroke" />
        <motion.path className="price-history-chart__line" initial={false} animate={{ d: pricePath }}
          transition={transition} vectorEffect="non-scaling-stroke" />
        {/* Round caps on a zero-length stroke stay circular when the plot stretches. */}
        <g aria-hidden="true" className="price-history-chart__endpoint">
          <motion.path initial={false} animate={{ d: endpointPath }} transition={transition}
            vectorEffect="non-scaling-stroke" className="price-history-chart__endpoint-outline" />
          <motion.path initial={false} animate={{ d: endpointPath }} transition={transition}
            vectorEffect="non-scaling-stroke" className="price-history-chart__endpoint-fill" />
        </g>
      </svg>
      <div className="price-history-chart__timeline" aria-hidden="true"><span>{t('Earlier', 'Раньше')}</span><span>{t('Now', 'Сейчас')}</span></div>
    </figure>
  );
}
