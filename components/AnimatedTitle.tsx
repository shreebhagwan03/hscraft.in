'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface AnimatedTitleProps {
  text: string;
  highlightWords?: string[];
  className?: string;
  style?: React.CSSProperties;
  tag?: 'h1' | 'h2' | 'h3';
}

export const AnimatedTitle: React.FC<AnimatedTitleProps> = ({
  text,
  highlightWords = [],
  className = '',
  style = {},
  tag = 'h2',
}) => {
  const words = text.split(' ');

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.06,
        delayChildren: 0.1,
      },
    },
  };

  const wordVariants = {
    hidden: { y: '110%', opacity: 0, rotateZ: 4 },
    visible: {
      y: '0%',
      opacity: 1,
      rotateZ: 0,
      transition: {
        type: 'spring' as const,
        damping: 18,
        stiffness: 140,
      },
    },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-40px' }}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '0.25em 0.35em',
        ...style,
      }}
      className={className}
    >
      {words.map((word, i) => {
        const isHighlight = highlightWords.some(
          (hw) => hw.toLowerCase() === word.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
        );

        return (
          <span
            key={i}
            style={{
              overflow: 'hidden',
              display: 'inline-block',
              lineHeight: 1.15,
            }}
          >
            <motion.span
              variants={wordVariants}
              style={{
                display: 'inline-block',
                color: isHighlight ? '#b45309' : 'inherit',
                fontStyle: isHighlight ? 'italic' : 'normal',
              }}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </motion.div>
  );
};
