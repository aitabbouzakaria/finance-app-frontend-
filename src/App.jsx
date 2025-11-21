import React, { useState, useEffect } from 'react';
import { Search, Heart, Clock, Users, ChefHat, X, Star, Sparkles } from 'lucide-react';

const SPOONACULAR_API_KEY = '877d3a7af4594254894d96291540e9a6'; // Users need to get their own free API key from spoonacular.com

// Storage utility for favorites (using localStorage as fallback)
const storage = {
  async get(key) {
    try {
      const value = localStorage.getItem(key);
      return value ? { value } : null;
    } catch (error) {
      console.error('Storage get error:', error);
      return null;
    }
  },
  async set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.error('Storage set error:', error);
    }
  }
};

export default function RecipeFinder() {
  const [searchQuery, setSearchQuery] = useState('');
  const [recipes, setRecipes] = useState([]);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('search');
  const [searchType, setSearchType] = useState('name');

  // Load favorites from storage
  useEffect(() => {
    loadFavorites();
  }, []);

  // Save favorites whenever they change
  useEffect(() => {
    if (favorites.length > 0) {
      saveFavorites();
    }
  }, [favorites]);

  const loadFavorites = async () => {
    try {
      const result = await storage.get('recipe-favorites');
      if (result && result.value) {
        setFavorites(JSON.parse(result.value));
      }
    } catch (error) {
      console.log('No favorites found');
    }
  };

  const saveFavorites = async () => {
    try {
      await storage.set('recipe-favorites', JSON.stringify(favorites));
    } catch (error) {
      console.error('Error saving favorites:', error);
    }
  };

  const searchRecipes = async () => {
    if (!searchQuery.trim()) {
      setError('Please enter a search term');
      return;
    }
    setLoading(true);
    setError('');
    
    try {
      const endpoint = searchType === 'name' 
        ? `https://api.spoonacular.com/recipes/complexSearch?query=${searchQuery}&number=12&addRecipeInformation=true&apiKey=${SPOONACULAR_API_KEY}`
        : `https://api.spoonacular.com/recipes/findByIngredients?ingredients=${searchQuery}&number=12&apiKey=${SPOONACULAR_API_KEY}`;
      
      const response = await fetch(endpoint);
      
      if (!response.ok) {
        throw new Error('Failed to fetch recipes. Please check your API key.');
      }
      
      const data = await response.json();
      const recipeList = searchType === 'name' ? data.results : data;
      
      setRecipes(recipeList);
      setActiveTab('search');
      
      if (recipeList.length === 0) {
        setError('No recipes found. Try different search terms!');
      }
    } catch (err) {
      setError(err.message || 'Error fetching recipes. Please try again.');
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecipeDetails = async (id) => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://api.spoonacular.com/recipes/${id}/information?apiKey=${SPOONACULAR_API_KEY}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch recipe details');
      }
      
      const data = await response.json();
      setSelectedRecipe(data);
    } catch (err) {
      setError('Error loading recipe details. Please try again.');
      console.error('Recipe details error:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = (recipe) => {
    const isFavorite = favorites.some(fav => fav.id === recipe.id);
    
    if (isFavorite) {
      setFavorites(favorites.filter(fav => fav.id !== recipe.id));
    } else {
      setFavorites([...favorites, recipe]);
    }
  };

  const isFavorite = (recipeId) => {
    return favorites.some(fav => fav.id === recipeId);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      searchRecipes();
    }
  };

  const RecipeCard = ({ recipe }) => (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
      <div className="relative">
        <img 
          src={recipe.image || 'https://via.placeholder.com/300x200?text=No+Image'} 
          alt={recipe.title}
          className="w-full h-48 object-cover"
        />
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(recipe);
          }}
          className="absolute top-3 right-3 p-2 bg-white rounded-full shadow-lg hover:scale-110 transition-transform"
        >
          <Heart 
            size={20} 
            className={isFavorite(recipe.id) ? 'fill-red-500 text-red-500' : 'text-gray-600'}
          />
        </button>
      </div>
      
      <div className="p-5">
        <h3 className="font-bold text-lg text-gray-800 mb-3 line-clamp-2 h-14">
          {recipe.title}
        </h3>
        
        <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
          {recipe.readyInMinutes && (
            <div className="flex items-center gap-1">
              <Clock size={16} />
              <span>{recipe.readyInMinutes} min</span>
            </div>
          )}
          {recipe.servings && (
            <div className="flex items-center gap-1">
              <Users size={16} />
              <span>{recipe.servings} servings</span>
            </div>
          )}
        </div>
        
        <button
          onClick={() => fetchRecipeDetails(recipe.id)}
          className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-semibold py-2.5 px-4 rounded-lg hover:from-orange-600 hover:to-pink-600 transition-all"
        >
          View Recipe
        </button>
      </div>
    </div>
  );

  const RecipeModal = ({ recipe, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white z-10 p-6 border-b flex justify-between items-center">
          <h2 className="text-3xl font-bold text-gray-800">{recipe.title}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={24} />
          </button>
        </div>
        
        <div className="p-6">
          <img 
            src={recipe.image} 
            alt={recipe.title}
            className="w-full h-64 object-cover rounded-2xl mb-6"
          />
          
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            {recipe.readyInMinutes && (
              <div className="bg-orange-50 p-4 rounded-xl text-center">
                <Clock size={24} className="mx-auto text-orange-500 mb-2" />
                <p className="font-semibold text-gray-800">{recipe.readyInMinutes} minutes</p>
                <p className="text-sm text-gray-600">Cook Time</p>
              </div>
            )}
            {recipe.servings && (
              <div className="bg-blue-50 p-4 rounded-xl text-center">
                <Users size={24} className="mx-auto text-blue-500 mb-2" />
                <p className="font-semibold text-gray-800">{recipe.servings} servings</p>
                <p className="text-sm text-gray-600">Serves</p>
              </div>
            )}
            {recipe.healthScore && (
              <div className="bg-green-50 p-4 rounded-xl text-center">
                <Star size={24} className="mx-auto text-green-500 mb-2" />
                <p className="font-semibold text-gray-800">{recipe.healthScore}/100</p>
                <p className="text-sm text-gray-600">Health Score</p>
              </div>
            )}
          </div>
          
          {recipe.extendedIngredients && (
            <div className="mb-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Sparkles className="text-orange-500" />
                Ingredients
              </h3>
              <ul className="grid md:grid-cols-2 gap-3">
                {recipe.extendedIngredients.map((ingredient, index) => (
                  <li key={index} className="flex items-start gap-2 bg-gray-50 p-3 rounded-lg">
                    <span className="text-orange-500 font-bold">•</span>
                    <span className="text-gray-700">{ingredient.original}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {recipe.instructions && (
            <div className="mb-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <ChefHat className="text-pink-500" />
                Instructions
              </h3>
              <div 
                className="prose max-w-none text-gray-700 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: recipe.instructions }}
              />
            </div>
          )}
          
          {recipe.summary && (
            <div>
              <h3 className="text-2xl font-bold text-gray-800 mb-4">Summary</h3>
              <div 
                className="prose max-w-none text-gray-700 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: recipe.summary }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-pink-50 to-purple-50">
      <div className="max-w-7xl mx-auto p-4 md:p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-gray-800 mb-3 flex items-center justify-center gap-3">
            <ChefHat className="text-orange-500" size={48} />
            Recipe Finder
          </h1>
          <p className="text-gray-600 text-lg">Discover delicious recipes from around the world</p>
        </div>

        {/* API Key Notice */}
        {SPOONACULAR_API_KEY === 'YOUR_API_KEY_HERE' && (
          <div className="bg-yellow-100 border-l-4 border-yellow-500 p-4 mb-6 rounded-lg">
            <p className="text-yellow-800 font-semibold">⚠️ API Key Required</p>
            <p className="text-yellow-700 text-sm mt-1">
              Please get a free API key from <a href="https://spoonacular.com/food-api" target="_blank" rel="noopener noreferrer" className="underline">spoonacular.com</a> and replace 'YOUR_API_KEY_HERE' in the code.
            </p>
          </div>
        )}

        {/* Search Section */}
        <div className="bg-white rounded-3xl shadow-xl p-6 mb-8">
          <div className="flex gap-4 mb-4">
            <button
              onClick={() => setSearchType('name')}
              className={`flex-1 py-3 px-6 rounded-xl font-semibold transition-all ${
                searchType === 'name'
                  ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Search by Recipe Name
            </button>
            <button
              onClick={() => setSearchType('ingredients')}
              className={`flex-1 py-3 px-6 rounded-xl font-semibold transition-all ${
                searchType === 'ingredients'
                  ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Search by Ingredients
            </button>
          </div>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={
                  searchType === 'name' 
                    ? 'Search for pasta, pizza, salad...' 
                    : 'Enter ingredients: chicken, tomato, garlic...'
                }
                className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:outline-none text-gray-800"
              />
            </div>
            <button
              onClick={searchRecipes}
              disabled={loading}
              className="bg-gradient-to-r from-orange-500 to-pink-500 text-white font-semibold px-8 py-4 rounded-xl hover:from-orange-600 hover:to-pink-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
              {error}
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8">
          <button
            onClick={() => setActiveTab('search')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
              activeTab === 'search'
                ? 'bg-white text-orange-500 shadow-lg'
                : 'text-gray-600 hover:bg-white hover:shadow'
            }`}
          >
            <Search size={20} />
            Search Results ({recipes.length})
          </button>
          <button
            onClick={() => setActiveTab('favorites')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
              activeTab === 'favorites'
                ? 'bg-white text-pink-500 shadow-lg'
                : 'text-gray-600 hover:bg-white hover:shadow'
            }`}
          >
            <Heart size={20} />
            Favorites ({favorites.length})
          </button>
        </div>

        {/* Recipe Grid */}
        {loading && activeTab === 'search' ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-orange-500 border-t-transparent"></div>
            <p className="mt-4 text-gray-600 font-semibold">Loading delicious recipes...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeTab === 'search' && recipes.length > 0 && recipes.map(recipe => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
            
            {activeTab === 'favorites' && favorites.length > 0 && favorites.map(recipe => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
            
            {activeTab === 'search' && recipes.length === 0 && !loading && (
              <div className="col-span-full text-center py-20">
                <ChefHat size={64} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 text-lg">Search for recipes to get started!</p>
              </div>
            )}
            
            {activeTab === 'favorites' && favorites.length === 0 && (
              <div className="col-span-full text-center py-20">
                <Heart size={64} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 text-lg">No favorite recipes yet. Start adding some!</p>
              </div>
            )}
          </div>
        )}

        {/* Recipe Modal */}
        {selectedRecipe && (
          <RecipeModal recipe={selectedRecipe} onClose={() => setSelectedRecipe(null)} />
        )}
      </div>
    </div>
  );
}

