// Simple category suggestion based on keywords
// This can be enhanced later with OpenAI API or other NLP libraries
const suggestCategory = (description) => {
  description = description.toLowerCase();

  const categories = {
    food: [
      'restaurant',
      'grocery',
      'food',
      'meal',
      'dinner',
      'lunch',
      'breakfast',
    ],
    transportation: [
      'gas',
      'fuel',
      'uber',
      'taxi',
      'bus',
      'train',
      'transport',
    ],
    utilities: ['electricity', 'water', 'internet', 'phone', 'utility'],
    entertainment: ['movie', 'game', 'concert', 'show', 'entertainment'],
    shopping: ['clothes', 'shoes', 'shopping', 'mall', 'retail'],
    health: ['doctor', 'medicine', 'medical', 'health', 'pharmacy'],
    housing: ['rent', 'mortgage', 'maintenance', 'repair'],
    education: ['book', 'course', 'tuition', 'school', 'college'],
  };

  for (const [category, keywords] of Object.entries(categories)) {
    if (keywords.some((keyword) => description.includes(keyword))) {
      return category;
    }
  }

  return 'others';
};

export { suggestCategory };
