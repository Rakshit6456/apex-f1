"use client";
import React, { useState } from 'react';
import Image from 'next/image';
import { ExternalLink, Clock, Newspaper, ChevronRight } from 'lucide-react';
import SpotlightCard from '../components/SpotlightCard';

export function FeaturedCard({ article }) {
    const [imgError, setImgError] = useState(false);

    return (
        <a href={article.link} target="_blank" rel="noopener noreferrer" className="block group">
            <SpotlightCard className="p-0 overflow-hidden rounded-3xl" spotlightColor="rgba(255, 24, 1, 0.08)">
                <div className="md:flex">
                    {/* Image */}
                    <div className="relative md:w-1/2 h-64 md:h-80 overflow-hidden flex-shrink-0">
                        {article.image && !imgError ? (
                            <Image
                                src={article.image}
                                alt={article.title}
                                fill
                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                loading="eager"
                                onError={() => setImgError(true)}
                                sizes="(max-width: 768px) 100vw, 50vw"
                            />
                        ) : (
                            <div className="w-full h-full bg-[#1A1A1A] flex items-center justify-center">
                                <Newspaper size={48} className="text-white/10" />
                            </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#111]/60 hidden md:block" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#111] to-transparent md:hidden" />
                    </div>

                    {/* Content */}
                    <div className="p-8 md:p-12 md:w-1/2 flex flex-col justify-center">
                        <div className="flex items-center space-x-3 mb-5">
                            <span className="text-[10px] uppercase tracking-widest text-[#FF1801] font-bold font-condensed border border-[#FF1801]/30 px-2 py-1 rounded-sm bg-[#FF1801]/10">
                                Featured
                            </span>
                            <span className="text-[10px] uppercase tracking-widest text-gray-500 font-condensed flex items-center gap-1.5">
                                <Clock size={10} />
                                {article.age}
                            </span>
                        </div>

                        <h2 className="text-2xl md:text-3xl font-black text-white uppercase font-condensed tracking-tight leading-tight mb-5 group-hover:text-[#FF1801] transition-colors duration-300">
                            {article.title}
                        </h2>

                        {article.description && (
                            <p className="text-gray-400 text-sm leading-relaxed mb-8 line-clamp-3">
                                {article.description}
                            </p>
                        )}

                        <div className="flex items-center text-[#FF1801] text-xs font-bold uppercase font-condensed tracking-widest gap-2 group-hover:gap-3 transition-all duration-300">
                            Read Full Story
                            <ChevronRight size={14} />
                        </div>
                    </div>
                </div>
            </SpotlightCard>
        </a>
    );
}

export function NewsCard({ article }) {
    const [imgError, setImgError] = useState(false);

    return (
        <a href={article.link} target="_blank" rel="noopener noreferrer" className="block group h-full">
            <SpotlightCard className="p-0 overflow-hidden h-full flex flex-col" spotlightColor="rgba(255, 24, 1, 0.06)">
                {/* Image */}
                <div className="relative w-full h-48 overflow-hidden flex-shrink-0">
                    {article.image && !imgError ? (
                        <Image
                            src={article.image}
                            alt={article.title}
                            fill
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                            onError={() => setImgError(true)}
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        />
                    ) : (
                        <div className="w-full h-full bg-[#1A1A1A] flex items-center justify-center">
                            <Newspaper size={32} className="text-white/10" />
                        </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-transparent to-transparent" />
                </div>

                {/* Content */}
                <div className="p-6 flex flex-col flex-1">
                    <div className="flex items-center space-x-2 mb-3">
                        <span className="text-xs uppercase tracking-widest text-[#FF1801] font-bold font-condensed">
                            {article.category || 'Formula 1'}
                        </span>
                        <span className="text-white/20">·</span>
                        <span className="text-xs uppercase tracking-widest text-gray-400 font-condensed flex items-center gap-1.5">
                            <Clock size={11} />
                            {article.age}
                        </span>
                    </div>

                    <h3 className="text-lg font-semibold text-white uppercase font-condensed tracking-tight leading-snug mb-3 group-hover:text-[#FF1801] transition-colors duration-300 line-clamp-3 flex-1">
                        {article.title}
                    </h3>

                    {article.description && (
                        <p className="text-gray-400 text-sm leading-relaxed mb-4 line-clamp-2">
                            {article.description}
                        </p>
                    )}

                    <div className="flex items-center text-xs text-[#FF1801] font-bold uppercase font-condensed tracking-widest gap-1.5 group-hover:gap-2.5 transition-all duration-300 mt-auto pt-2 border-t border-white/5">
                        Read More
                        <ExternalLink size={12} />
                    </div>
                </div>
            </SpotlightCard>
        </a>
    );
}
