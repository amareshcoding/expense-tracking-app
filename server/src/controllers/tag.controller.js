import Tag from '../models/tag.model.js';

// Get all tags for the user
export const getTags = async (req, res) => {
  try {
    const tags = await Tag.find({ user: req.user.id });
    res.json(tags);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Create a new tag
export const createTag = async (req, res) => {
  try {
    const { name, color } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Please provide a tag name' });
    }

    // Check if tag already exists for this user
    const existingTag = await Tag.findOne({
      name: name.trim(),
      user: req.user.id,
    });

    if (existingTag) {
      return res.status(400).json({ message: 'Tag already exists' });
    }

    const tag = await Tag.create({
      name: name.trim(),
      color,
      user: req.user.id,
    });

    res.status(201).json(tag);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Update a tag
export const updateTag = async (req, res) => {
  try {
    const tag = await Tag.findById(req.params.id);

    if (!tag) {
      return res.status(404).json({ message: 'Tag not found' });
    }

    // Check ownership
    if (tag.user.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    const { name } = req.body;
    if (name) {
      // Check if the new name already exists for another tag
      const existingTag = await Tag.findOne({
        name: name.trim(),
        user: req.user.id,
        _id: { $ne: req.params.id },
      });

      if (existingTag) {
        return res.status(400).json({ message: 'Tag name already exists' });
      }
    }

    const updatedTag = await Tag.findByIdAndUpdate(
      req.params.id,
      { ...req.body, name: req.body.name?.trim() },
      { new: true }
    );

    res.json(updatedTag);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a tag
export const deleteTag = async (req, res) => {
  try {
    const tag = await Tag.findById(req.params.id);

    if (!tag) {
      return res.status(404).json({ message: 'Tag not found' });
    }

    // Check ownership
    if (tag.user.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await tag.deleteOne();

    res.json({ id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
