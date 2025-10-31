import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import type { Product } from '../types/database';
import { useCart } from '../context/CartContext';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const imageUrl = product.images[0] || 'https://via.placeholder.com/400x400?text=No+Image';

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    addItem(product, 1);
  };

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group bg-white rounded-lg shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden border border-gray-100 w-64"
    >
      <div className="aspect-square overflow-hidden bg-gray-100">
      <img
        src={imageUrl}
        alt={product.title}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        loading="lazy"
      />
      </div>

      <div className="p-3">
      <h3 className="font-semibold text-gray-900 group-hover:text-[#0ea5a4] transition-colors line-clamp-2 mb-2 text-sm">
        {product.title}
      </h3>

      <div className="flex items-center justify-between">
        <div>
        <span className="text-lg font-bold text-gray-900">
          DA {product.price.toFixed(2)}
        </span>
        {product.stock_quantity > 0 ? (
          <p className="text-xs text-green-600 mt-0.5">In Stock</p>
        ) : (
          <p className="text-xs text-red-600 mt-0.5">Out of Stock</p>
        )}
        </div>

        <button
        onClick={handleAddToCart}
        disabled={product.stock_quantity === 0}
        className="p-2 bg-[#0ea5a4] text-white rounded-lg hover:bg-[#0d9492] transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
        aria-label="Add to cart"
        >
        <ShoppingCart className="h-3.5 w-3.5" />
        </button>
      </div>
      </div>
    </Link>
  );
}