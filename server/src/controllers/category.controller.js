import Category from '../models/category.model.js';

// Get all categories for the user
export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({ user: req.user.id });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Create a new category
export const createCategory = async (req, res) => {
  try {
    const { name, description, color, icon } = req.body;

    if (!name) {
      return res
        .status(400)
        .json({ message: 'Please provide a category name' });
    }

    // Check if category already exists for this user
    const existingCategory = await Category.findOne({
      name: name.trim(),
      user: req.user.id,
    });

    if (existingCategory) {
      return res.status(400).json({ message: 'Category already exists' });
    }

    const category = await Category.create({
      name: name.trim(),
      description,
      color,
      icon,
      user: req.user.id,
    });

    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Update a category
export const updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    // Check ownership
    if (category.user.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    const { name } = req.body;
    if (name) {
      // Check if the new name already exists for another category
      const existingCategory = await Category.findOne({
        name: name.trim(),
        user: req.user.id,
        _id: { $ne: req.params.id },
      });

      if (existingCategory) {
        return res
          .status(400)
          .json({ message: 'Category name already exists' });
      }
    }

    const updatedCategory = await Category.findByIdAndUpdate(
      req.params.id,
      { ...req.body, name: req.body.name?.trim() },
      { new: true }
    );

    res.json(updatedCategory);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a category
export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    // Check ownership
    if (category.user.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await category.deleteOne();

    res.json({ id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
