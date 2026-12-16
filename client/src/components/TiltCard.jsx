import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useMotionTemplate } from 'framer-motion';

export default function TiltCard({
  children,
  className = '',
  maxTilt = 10,
  scale = 1.025,
  glare = true,
  ...props
}) {
  const cardRef = useRef(null);
  const innerRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  // Raw mouse coordinates normalized from -0.5 to 0.5
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Springs for smooth physics animation
  const springConfig = { damping: 24, stiffness: 180, mass: 0.7 };
  const smoothX = useSpring(x, springConfig);
  const smoothY = useSpring(y, springConfig);

  // Map to 3D rotation angles
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-maxTilt, maxTilt]);

  // Glare position percentage (0% to 100%)
  const glareX = useTransform(smoothX, [-0.5, 0.5], [0, 100]);
  const glareY = useTransform(smoothY, [-0.5, 0.5], [0, 100]);
  const glareBackground = useMotionTemplate`radial-gradient(circle 260px at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.12), transparent 75%)`;

  const handleMouseMove = (event) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    const normalizedX = mouseX / rect.width - 0.5;
    const normalizedY = mouseY / rect.height - 0.5;

    x.set(normalizedX);
    y.set(normalizedY);

    // Feed the CSS spotlight (--mx/--my) on the card surface
    if (innerRef.current) {
      innerRef.current.style.setProperty('--mx', `${(mouseX / rect.width) * 100}%`);
      innerRef.current.style.setProperty('--my', `${(mouseY / rect.height) * 100}%`);
    }
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: 1200,
        transformStyle: 'preserve-3d',
      }}
      className={`relative h-full ${className}`}
      {...props}
    >
      <motion.div
        ref={innerRef}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        animate={{
          scale: isHovered ? scale : 1,
        }}
        transition={{ duration: 0.2 }}
        className="h-full w-full relative"
      >
        {children}

        {/* Dynamic Specular Glare Shine Overlay */}
        {glare && (
          <motion.div
            className="absolute inset-0 rounded-[inherit] pointer-events-none transition-opacity duration-300"
            style={{
              opacity: isHovered ? 0.6 : 0,
              background: glareBackground,
              zIndex: 30,
            }}
          />
        )}
      </motion.div>
    </motion.div>
  );
}
