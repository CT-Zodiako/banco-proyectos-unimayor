import { resolveTechIcon } from '../lib/tech-icons';

const SIZE = 18;

/** Icon before a hardware or software item of a project (src/lib/tech-icons.js): the official brand logo in its own color
    made readable on the table (S5), or a generic lucide-react icon of its category. Decorative: the item name is written
    next to it in the same cell. */
const TechIcon = ({ name, kind }) => {
    const icon = resolveTechIcon(name, kind);
    if (icon.type === 'brand') {
        return (
            <svg viewBox="0 0 24 24" width={SIZE} height={SIZE} fill={icon.color} aria-hidden="true" focusable="false" className="tech-icon" data-tech-icon="brand" data-brand={icon.slug}>
                <path d={icon.path} />
            </svg>
        );
    }
    const { Icon } = icon;
    return <Icon size={SIZE} aria-hidden="true" focusable="false" className="tech-icon text-sem-text-2" data-tech-icon={icon.category} />;
};

export default TechIcon;
